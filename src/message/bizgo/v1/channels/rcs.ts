// See https://developers.bizgo.io/api-sdk/api-reference/comm/rcs

type RcsButtonAction = {
	urlAction?: { openUrl: { url: string } };
	dialerAction?: { dialPhoneNumber: { phoneNumber: string } };
	mapAction?: {
		showLocation: {
			location: { latitude: number; longitude: number; label?: string; query: string };
			fallbackUrl?: string;
		};
		requestLocationPush?: Record<string, unknown>;
	};
	calendarAction?: {
		createCalendarEvent: {
			startTime: string;
			endTime: string;
			title: string;
			description?: string;
		};
	};
	composeAction?: RcsComposeAction;
};

// Either a text or a recording message, not both.
type RcsComposeAction =
	| {
			composeTextMessage: { phoneNumber: string; text?: string };
			composeRecordingMessage?: never;
	  }
	| {
			composeTextMessage?: never;
			composeRecordingMessage: { phoneNumber: string; type: 'VIDEO' | 'AUDIO' };
	  };

type RcsSuggestion = {
	displayText: string;
	action?: RcsButtonAction;
};

type RcsMessageBase<Body> = {
	from: string;
	body: { title?: string; description?: string; media?: string } & Body;
	buttons?: { suggestions?: RcsSuggestion[] }[];
	formatId: string;
	brandKey: string;
	brandId?: string;
	groupId?: string;
	expiryOption?: string;
	agencyId?: string;
	agencyKey?: string;
	ttl?: string;
};

// 통합 RCS, the only RCS that reservations take.
export type RcsMessage = RcsMessageBase<{
	title1?: string;
	title2?: string;
	customParam?: string;
}>;

// 안드로이드 RCS. Numbered fields are typed as documented (e.g. only `subTitle1`, not up to `subTitle5`).
export type AndroidRcsMessage = RcsMessageBase<{
	mediaUrl?: string;
	mTitle?: string;
	mTitleMedia?: string;
	subMainTitle?: string;
	subTitle1?: string;
	subDesc1?: string;
	subImgTitle?: string;
	subImgMedia1?: string;
	subImgMediaUrl1?: string;
	subImgDesc1?: string;
	thumbMedia1?: string;
	thumbMediaUrl1?: string;
	cellTitle?: string;
	cellLeft1?: string;
	cellRight1?: string;
	itemMedia?: string;
	itemMediaUrl?: string;
	itemTitle?: string;
	itemDesc?: string;
	notice?: string;
	bannerMedia?: string;
	bannerMediaUrl?: string;
}> & {
	copyAllowed?: string;
	header?: string;
	footer?: string;
};
