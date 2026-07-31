import type { ImageSourcePropType } from 'react-native';

export type PostFeedItem = {
  id: string;
  image: ImageSourcePropType;
  /** Pre-blurred variant — used for the action-bar frost (no live BlurView). */
  blurImage: ImageSourcePropType;
  favoriteCount: number;
  shareCount: number;
  copyCount: number;
  downloadCount: number;
  isFavorite: boolean;
};

export const POST_FEED_DATA: PostFeedItem[] = [
  {
    id: 'pf-1',
    image: require('../../assets/postfeed/Morning_1.jpg'),
    blurImage: require('../../assets/postfeed/Morning_1-blur.jpg'),
    favoriteCount: 45,
    shareCount: 32,
    copyCount: 18,
    downloadCount: 27,
    isFavorite: false,
  },
  {
    id: 'pf-2',
    image: require('../../assets/postfeed/Sayari_2.jpg'),
    blurImage: require('../../assets/postfeed/Sayari_2-blur.jpg'),
    favoriteCount: 38,
    shareCount: 21,
    copyCount: 15,
    downloadCount: 19,
    isFavorite: false,
  },
  {
    id: 'pf-3',
    image: require('../../assets/postfeed/Birthday_4.jpg'),
    blurImage: require('../../assets/postfeed/Birthday_4-blur.jpg'),
    favoriteCount: 62,
    shareCount: 48,
    copyCount: 22,
    downloadCount: 35,
    isFavorite: true,
  },
  {
    id: 'pf-4',
    image: require('../../assets/postfeed/Friends.jpg'),
    blurImage: require('../../assets/postfeed/Friends-blur.jpg'),
    favoriteCount: 29,
    shareCount: 17,
    copyCount: 12,
    downloadCount: 14,
    isFavorite: false,
  },
  {
    id: 'pf-5',
    image: require('../../assets/postfeed/Jokes_17.jpg'),
    blurImage: require('../../assets/postfeed/Jokes_17-blur.jpg'),
    favoriteCount: 53,
    shareCount: 41,
    copyCount: 28,
    downloadCount: 33,
    isFavorite: false,
  },
  {
    id: 'pf-6',
    image: require('../../assets/postfeed/Sayari_3.jpg'),
    blurImage: require('../../assets/postfeed/Sayari_3-blur.jpg'),
    favoriteCount: 34,
    shareCount: 19,
    copyCount: 16,
    downloadCount: 21,
    isFavorite: false,
  },
  {
    id: 'pf-7',
    image: require('../../assets/postfeed/Night_2.jpg'),
    blurImage: require('../../assets/postfeed/Night_2-blur.jpg'),
    favoriteCount: 41,
    shareCount: 26,
    copyCount: 20,
    downloadCount: 24,
    isFavorite: true,
  },
  {
    id: 'pf-8',
    image: require('../../assets/postfeed/Anniversary_1.jpg'),
    blurImage: require('../../assets/postfeed/Anniversary_1-blur.jpg'),
    favoriteCount: 57,
    shareCount: 44,
    copyCount: 25,
    downloadCount: 38,
    isFavorite: false,
  },
  {
    id: 'pf-9',
    image: require('../../assets/postfeed/Jokes_34.jpg'),
    blurImage: require('../../assets/postfeed/Jokes_34-blur.jpg'),
    favoriteCount: 31,
    shareCount: 22,
    copyCount: 14,
    downloadCount: 17,
    isFavorite: false,
  },
  {
    id: 'pf-10',
    image: require('../../assets/postfeed/Sayari_6.jpg'),
    blurImage: require('../../assets/postfeed/Sayari_6-blur.jpg'),
    favoriteCount: 46,
    shareCount: 30,
    copyCount: 23,
    downloadCount: 29,
    isFavorite: false,
  },
];
