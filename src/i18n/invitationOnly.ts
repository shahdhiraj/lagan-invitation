/**
 * Wording used while the marketplace is off (see ../lib/features.ts): the same places in the interface, saying only
 * what the invitation cards do. Imported by the server too, so it must not import anything at run time.
 */
export const INVITE_ONLY = {
  en: {
    tagline: "Online wedding invitations",
    notFound: "That page doesn't exist.",
    footerNote: "Sample data for development. All people shown are fictional.",
    clientSubtitle: "Manage your invitation card, its sections, ceremonies and guest replies.",
    adminSubtitle: "Look after accounts, saved invitations and system status.",
    feature: { t: "Animated openings", b: "Every design opens in its own way, with music guests can switch off." },
    auth: {
      demoClientBody: "Invitation, guests",
      demoAdminBody: "Users, invitations, platform",
      roleClientBody: "Build your invitation, share one link and collect guest replies.",
      roleAdminBody: "Run the platform: manage accounts and invitations. Needs an invitation code.",
      sideAdminTitle: "Look after the platform",
      sideAdminBody: "Manage accounts and see the invitations couples have saved.",
      sideSignInTitle: "Making a wedding card?",
      sideSignInBody: "Animated invitations and guest replies, in Nepali, Hindi and English.",
    },
    dataBody: "Wedding details and guest replies are kept in this browser. Download a copy or erase it.",
  },
  ne: {
    tagline: "अनलाइन विवाह निम्तो",
    notFound: "यो पृष्ठ छैन।",
    footerNote: "विकासका लागि नमुना डाटा। देखाइएका सबै व्यक्ति काल्पनिक हुन्।",
    clientSubtitle: "आफ्नो निम्तो कार्ड, खण्डहरू, कार्यक्रम र पाहुनाका जवाफ व्यवस्थापन गर्नुहोस्।",
    adminSubtitle: "खाता, सुरक्षित निम्तो र प्रणालीको अवस्था हेर्नुहोस्।",
    feature: { t: "चलायमान खुल्ने शैली", b: "हरेक डिजाइन आफ्नै तरिकाले खुल्छ, र पाहुनाले सङ्गीत बन्द गर्न सक्छन्।" },
    auth: {
      demoClientBody: "निमन्त्रणा, पाहुना",
      demoAdminBody: "प्रयोगकर्ता, निमन्त्रणा, प्लेटफर्म",
      roleClientBody: "निमन्त्रणा बनाउनुहोस्, एउटै लिङ्क पठाउनुहोस् र पाहुनाका जवाफ जम्मा गर्नुहोस्।",
      roleAdminBody: "प्लेटफर्म सञ्चालन: खाता र निमन्त्रणा व्यवस्थापन गर्नुहोस्। निमन्त्रणा कोड चाहिन्छ।",
      sideAdminTitle: "प्लेटफर्मको हेरचाह गर्नुहोस्",
      sideAdminBody: "खाता व्यवस्थापन गर्नुहोस् र दम्पतीले सुरक्षित गरेका निमन्त्रणा हेर्नुहोस्।",
      sideSignInTitle: "विवाहको निम्तो बनाउँदै हुनुहुन्छ?",
      sideSignInBody: "चलायमान निमन्त्रणा र पाहुनाका जवाफ, नेपाली, हिन्दी र अङ्ग्रेजीमा।",
    },
    dataBody: "विवाहको विवरण र अतिथिका जवाफ यही ब्राउजरमा राखिएका छन्। प्रतिलिपि डाउनलोड गर्न वा मेटाउन सक्नुहुन्छ।",
  },
  hi: {
    tagline: "ऑनलाइन विवाह निमंत्रण",
    notFound: "यह पृष्ठ मौजूद नहीं है।",
    footerNote: "विकास के लिए नमूना डेटा। दिखाए गए सभी लोग काल्पनिक हैं।",
    clientSubtitle: "अपना निमंत्रण कार्ड, उसके खंड, समारोह और अतिथियों के जवाब सँभालें।",
    adminSubtitle: "खाते, सहेजे निमंत्रण और सिस्टम की स्थिति देखें।",
    feature: { t: "चलते-फिरते उद्घाटन", b: "हर डिज़ाइन अपने ढंग से खुलता है, और अतिथि संगीत बंद कर सकते हैं।" },
    auth: {
      demoClientBody: "निमंत्रण, अतिथि",
      demoAdminBody: "उपयोगकर्ता, निमंत्रण, प्लेटफ़ॉर्म",
      roleClientBody: "निमंत्रण बनाएँ, एक लिंक भेजें और अतिथियों के जवाब जमा करें।",
      roleAdminBody: "प्लेटफ़ॉर्म चलाएँ: खाते और निमंत्रण सँभालें। निमंत्रण कोड चाहिए।",
      sideAdminTitle: "प्लेटफ़ॉर्म की देखभाल करें",
      sideAdminBody: "खाते सँभालें और दंपतियों के सहेजे निमंत्रण देखें।",
      sideSignInTitle: "शादी का कार्ड बना रहे हैं?",
      sideSignInBody: "चलते-फिरते निमंत्रण और अतिथियों के जवाब, नेपाली, हिन्दी और अंग्रेज़ी में।",
    },
    dataBody: "विवाह का विवरण और अतिथियों के जवाब इसी ब्राउज़र में रखे हैं। प्रति डाउनलोड करें या मिटाएँ।",
  },
};
