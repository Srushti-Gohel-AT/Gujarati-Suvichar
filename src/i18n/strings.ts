export const strings = {
  app: {
    title: 'ગુજરાતી સુવિચાર',
    headerAccessibilityLabel: 'મનપસંદ સુવિચાર',
  },
  tabs: {
    home: 'હોમ',
    categories: 'શ્રેણીઓ',
    posts: 'પોસ્ટ ફીડ',
    settings: 'સેટિંગ્સ',
  },
  screens: {
    home: {
      title: 'સુવિચાર',
      subtitle: 'Welcome to Gujarati Suvichar',
      categoriesTitle: 'શ્રેણીઓ',
      categoriesError: 'શ્રેણીઓ લોડ થઈ શકી નહીં',
      categoriesEmpty: 'કોઈ શ્રેણી ઉપલબ્ધ નથી',
      popularTitle: 'લોકપ્રિય સુવિચાર',
    },
    categories: {
      title: 'શ્રેણીઓ',
      subtitle: 'Browse quote categories',
      searchPlaceholder: 'શોધો...',
      loadError: 'શ્રેણીઓ લોડ થઈ શકી નહીં',
      empty: 'કોઈ શ્રેણી ઉપલબ્ધ નથી',
      filterEmpty: 'કોઈ પરિણામ મળ્યું નથી',
    },
    subcategories: {
      loadError: 'ઉપશ્રેણીઓ લોડ થઈ શકી નહીં',
      empty: 'કોઈ ઉપશ્રેણી ઉપલબ્ધ નથી',
    },
    categoryQuotes: {
      empty: 'કોઈ સુવિચાર ઉપલબ્ધ નથી',
    },
    posts: {
      title: 'પોસ્ટ ફીડ',
      subtitle: 'Browse posts',
    },
    likedQuotes: {
      title: 'મનપસંદ સુવિચાર',
      subtitle: 'તમારા મનપસંદ સુવિચાર અહીં દેખાશે',
    },
  },
  navigation: {
    likedQuotesTitle: 'મનપસંદ સુવિચાર',
    quoteCardEditTitle: 'Quote Card Edit',
  },
  actions: {
    copied: 'ક્લિપબોર્ડ પર કૉપી થયું',
    copyFailed: 'કૉપી થઈ શકી નહીં',
    downloaded: 'ફોટો ગેલેરીમાં સેવ થયો',
    downloadFailed: 'ડાઉનલોડ થઈ શકી નહીં',
    shared: 'શેર થયું',
    shareFailed: 'શેર થઈ શકી નહીં',
    liked: 'મનપસંદમાં ઉમેરાયું',
    unliked: 'મનપસંદમાંથી દૂર કર્યું',
  },
  settings: {
    darkTheme: 'ડાર્ક થીમ',
    shareApp: 'એપ શેર કરો',
    rateApp: 'એપને રેટિંગ આપો',
    shareMessage:
      'ગુજરાતી સુવિચાર એપ ડાઉનલોડ કરો — રોજ નવા સુવિચાર વાંચો!',
    shareTitle: 'ગુજરાતી સુવિચાર',
    version: 'વર્ઝન 1.0.0',
  },
  rating: {
    title: 'તમને અમારી એપનો અનુભવ કેવો લાગ્યો?',
    submit: 'સબમિટ કરો',
    dismiss: 'હાલ નહીં, આભાર!',
    starAccessibilityLabel: (value: number) => `${value} સ્ટાર`,
  },
} as const;
