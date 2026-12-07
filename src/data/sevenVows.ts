/**
 * The seven vows (सप्तपदी, the seven steps taken around the sacred fire). These are the traditional vows in common
 * wording, shown the same on every invitation; they are not details the family supplied, so they are kept apart from
 * WeddingData. Each has an ordinal, a theme and one sentence.
 */
export type Vow = { ordinal: string; theme: string; text: string };

export const VOWS_EYEBROW = "सप्तपदी";
export const VOWS_TITLE = "सात वचन";
export const VOWS_LEDE = "अग्नि को साक्षी मानकर लिए गए सात फेरों के सात वचन";

export const SEVEN_VOWS: readonly Vow[] = [
  { ordinal: "प्रथम वचन", theme: "अन्न एवं पोषण", text: "हम सुख-दुख में साथ रहकर घर के पोषण और समृद्धि के लिए मिलकर परिश्रम करेंगे।" },
  { ordinal: "द्वितीय वचन", theme: "शक्ति एवं स्वास्थ्य", text: "हम तन, मन और बुद्धि से स्वस्थ और सशक्त रहकर एक-दूसरे को बल देंगे।" },
  { ordinal: "तृतीय वचन", theme: "धन एवं धर्म", text: "सत्य और धर्म के मार्ग पर चलकर धन अर्जित करेंगे और उसे परिवार के कल्याण में लगाएँगे।" },
  { ordinal: "चतुर्थ वचन", theme: "सुख एवं सम्मान", text: "घर में प्रेम, आदर और शांति बनाए रखेंगे तथा एक-दूसरे और परिवार का सम्मान करेंगे।" },
  { ordinal: "पंचम वचन", theme: "परिवार एवं संस्कार", text: "अपने परिवार और संतान को उत्तम संस्कार देने तथा उनके कल्याण का दायित्व साथ निभाने का संकल्प लेंगे।" },
  { ordinal: "षष्ठ वचन", theme: "संयम एवं धैर्य", text: "जीवन में संयम, धैर्य और विश्वास रखकर हर ऋतु और हर परिस्थिति में एक-दूसरे का साथ देंगे।" },
  { ordinal: "सप्तम वचन", theme: "मित्रता एवं अटूट साथ", text: "सच्चे मित्र और जीवनसाथी बनकर जीवन भर साथ चलेंगे और इस पावन बंधन को अटूट रखेंगे।" },
];
