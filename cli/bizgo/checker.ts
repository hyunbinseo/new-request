// Checks the hand-written types in types.ts against docs.tsv both ways: every documented field must match,
// and every field in the types must be documented.

import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { API, IndexKind, SymbolFlags, TypeFlags, type Type } from 'typescript/sync';

const TYPES_PATH = join(import.meta.dirname, 'types.ts');
const SNAPSHOT_PATH = join(import.meta.dirname, 'docs.tsv');

using api = new API({ cwd: join(import.meta.dirname, '../..') });
const snapshot = api.createSnapshot({ openFiles: [TYPES_PATH] });
const project = snapshot.getDefaultProjectForFile(TYPES_PATH);
if (!project) throw new Error(`No project for ${TYPES_PATH}`);
const { checker } = project;

const module = checker.getSymbolOfSourceFile(TYPES_PATH);
const exported = (name: string) => {
	const symbol = module && checker.getExportsOfModule(module).find((s) => s.name === name);
	if (!symbol) throw new Error(`${name} is not exported from ${TYPES_PATH}`);
	return checker.getDeclaredTypeOfSymbol(symbol);
};
const Endpoints = exported('Endpoints');
const Sections = exported('Sections');
const Undocumented = new Set(
	members(exported('Undocumented')).flatMap((t) => (t.isStringLiteralType() ? [t.value] : [])),
);

// A union is checked per member, like a distributive conditional type.
function members(type: Type): readonly Type[] {
	if (type.flags & TypeFlags.Never) return [];
	return type.isUnionType() ? type.getTypes() : [type];
}

const property = (type: Type, key: string) => {
	const symbol = checker.getPropertyOfType(type, key);
	return symbol && { symbol, type: checker.getNonNullableType(checker.getTypeOfSymbol(symbol)) };
};
// A key typed `never` (e.g. `fileKey?: never`) marks a member without the field.
const has = (type: Type, key: string) =>
	!((property(type, key)?.type.flags ?? TypeFlags.Never) & TypeFlags.Never);
const optional = (type: Type, key: string) =>
	!!((checker.getPropertyOfType(type, key)?.flags ?? 0) & SymbolFlags.Optional);
const element = (type: Type) =>
	checker.isArrayType(type) && type.isTypeReference()
		? checker.getTypeArguments(type)[0]
		: undefined;

// Fields under an index signature (e.g. Record<string, unknown>) aren't checked.
const OPAQUE = Symbol('opaque');
type Member = Type | typeof OPAQUE;
const opaque = (type: Member): type is typeof OPAQUE =>
	type === OPAQUE || !!checker.getIndexInfoOfType(type, IndexKind.String);

// Resolves one path segment (e.g. `messageFlow[]`).
const step = (parent: readonly Member[], segment: string) =>
	parent.flatMap((type): Member[] => {
		if (opaque(type)) return [OPAQUE];
		const value = property(type, segment.replace(/\[\]$/, ''))?.type;
		if (!value) return [];
		if (!segment.endsWith('[]')) return [...members(value)];
		return members(value).flatMap((t) => members(element(t) ?? checker.getNeverType()));
	});

const BASE: Record<string, () => Type> = {
	String: () => checker.getStringType(),
	Integer: () => checker.getNumberType(),
	Long: () => checker.getNumberType(),
	Number: () => checker.getNumberType(),
	Double: () => checker.getNumberType(),
	Boolean: () => checker.getBooleanType(),
	Object: () => checker.getNonPrimitiveType(),
};

// Whether every member of `type` is assignable to the documented type (e.g. `Object Array`).
const matches = (type: Type, documented: string): boolean => {
	const item = documented.match(/^(.+) Array$/)?.[1];
	if (item)
		return members(type).every((t) => {
			const e = element(t);
			return !!e && matches(e, item);
		});
	const base = BASE[documented];
	return !base || checker.isTypeAssignableTo(type, base());
};

const root = (page: string, endpoint: string, section: string, group: string): Member[] => {
	if (group === 'Path Parameters') return [OPAQUE]; // function arguments (e.g. `getReservation(resvKey, opts)`)
	// Keyed by endpoint too, since a page may reuse a section title across endpoints.
	const narrowed =
		group === 'Body Parameters' &&
		[page, endpoint, section].reduce<Type | undefined>(
			(type, key) => type && checker.getTypeOfPropertyOfType(type, key),
			Sections,
		);
	if (narrowed) return [...members(narrowed)];
	const groups = checker.getTypeOfPropertyOfType(Endpoints, endpoint);
	const body = groups && checker.getTypeOfPropertyOfType(groups, group);
	return body ? [...members(body)] : [];
};

const check = (row: string[]) => {
	const [page = '', endpoint = '', section = '', group = '', path = '', documented = ''] = row;
	// Returns are all documented as optional
	const required = group === 'Returns' ? '' : row[6];
	const segments = path.split('.');
	const key = segments.pop() ?? '';
	const parent = segments.reduce(step, root(page, endpoint, section, group));

	// Members of the parent union that have the key.
	const having = parent.filter((t) => opaque(t) || has(t, key));
	if (!having.length) return ['missing'];

	const type = documented.replace(/\(\d+\)$/, '');
	const problems = new Set<string>();
	// A field's type, and its required flag, must match in every member that has it.
	for (const t of having) {
		if (opaque(t)) continue;
		if (!matches(property(t, key)!.type, type)) problems.add(`should be ${type}`);
		else if (required === 'Yes' && optional(t, key)) problems.add('should be required');
	}
	// A field is optional when any member of the parent union lacks it or makes it optional
	// (e.g. `messageFlow[].sms`, since other channels lack it).
	if (required === 'No' && !parent.some((t) => opaque(t) || !has(t, key) || optional(t, key)))
		problems.add('should be optional');
	return [...problems];
};

// Every field path in a type, in the docs' notation (e.g. `messageFlow[].sms.from`).
// Fields under an index signature (e.g. Record<string, unknown>) aren't listed.
const paths = (type: Type, prefix = ''): string[] =>
	members(type).flatMap((t) =>
		checker.getPropertiesOfType(t).flatMap((symbol) => {
			const value = checker.getNonNullableType(checker.getTypeOfSymbol(symbol));
			if (value.flags & TypeFlags.Never) return [];
			const path = `${prefix}${symbol.name}`;
			return [path, ...members(value).flatMap((v) => nested(v, path))];
		}),
	);
const nested = (value: Type, path: string): string[] => {
	const item = element(value);
	if (item) return members(item).flatMap((e) => (object(e) ? paths(e, `${path}[].`) : []));
	return object(value) && !opaque(value) ? paths(value, `${path}.`) : [];
};
const object = (type: Type) => checker.isTypeAssignableTo(type, checker.getNonPrimitiveType());

const rows = (await readFile(SNAPSHOT_PATH, 'utf8'))
	.trim()
	.split('\n')
	.slice(1)
	.map((line) => line.split('\t'));

const errors = rows.flatMap((row) =>
	check(row).map((problem) => `${row.slice(0, 7).join('\t')}\t${problem}`),
);

// Paths in the types that the docs don't list for the endpoint, as `<endpoint> | <group> | <path>`.
const documented = new Set(
	rows.map(([, endpoint, , group, path]) => `${endpoint} | ${group} | ${path}`),
);
const groups = new Set(rows.map(([, endpoint, , group]) => `${endpoint}\t${group}`));
for (const key of groups) {
	const [endpoint = '', group = ''] = key.split('\t');
	if (group === 'Path Parameters') continue;
	const body = root('', endpoint, '', group);
	for (const path of new Set(body.flatMap((t) => (opaque(t) ? [] : paths(t))))) {
		const extra = `${endpoint} | ${group} | ${path}`;
		if (!documented.has(extra) && !Undocumented.has(extra)) errors.push(`${extra}\tundocumented`);
	}
}

console.log(`${rows.length} fields checked against ${TYPES_PATH}`);
if (errors.length) {
	console.error(`${errors.length} fields differ:\n${errors.join('\n')}`);
	process.exitCode = 1;
}
