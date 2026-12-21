import type {MouseEvent, CSSProperties, ReactNode, ComponentType} from 'react';

type Key = string | number;

export interface ImageTag {
  value: ReactNode;
  title: string;
  key?: Key;
}

export interface Image {
  image: PhotographyImageWithMetadata;
  key?: Key;
  width: number;
  height: number;
  nano?: string;
  src?: string;
  alt?: string;
  tags?: ImageTag[];
  isSelected?: boolean;
  caption?: ReactNode;
  customOverlay?: ReactNode;
  thumbnailCaption?: ReactNode;
  orientation?: number;
}

export type LayoutItem = {width: number; height: number; orientation?: number};

export type ImageExtended<T extends LayoutItem = Image> = T & {
  scaledWidth: number;
  scaledHeight: number;
  viewportWidth: number;
  marginLeft: number;
};

export interface BuildLayoutOptions {
  containerWidth: number;
  maxItems?: number;
  rowHeight?: number;
  margin?: number;
}

export type ImageExtendedRow<T extends LayoutItem = Image> = ImageExtended<T>[];

export type EventHandler<T extends Image = Image> = (
  index: number,
  item: T,
  event: MouseEvent<HTMLElement>,
) => void;

export type StyleFunctionContext<T extends Image = ImageExtended> = {
  item: T;
};

export type StyleFunction<T extends Image = ImageExtended> = (
  context: StyleFunctionContext<T>,
) => CSSProperties;

export type StyleProp<T extends Image = ImageExtended> =
  | CSSProperties
  | StyleFunction<T>;

export interface ImageProps<T extends ImageExtended = ImageExtended> {
  item: T;
  index: number;
  margin: number;
  isSelectable: boolean;
  onClick: (index: number, event: MouseEvent<HTMLElement>) => void;
  onSelect: (index: number, event: MouseEvent<HTMLElement>) => void;
  tileViewportStyle: StyleProp<T>;
  thumbnailStyle: StyleProp<T>;
  tagStyle: StyleProp<T>;
  height?: number;
  thumbnailImageComponent?: ComponentType<ThumbnailImageProps<T>>;
}

export interface ThumbnailImageComponentImageProps {
  key: string | number;
  src?: string;
  alt: string;
  title?: string;
  style: CSSProperties;
}

export type ThumbnailImageProps<T extends ImageExtended = ImageExtended> =
  ImageProps<T> & {
    imageProps: ThumbnailImageComponentImageProps;
  };

export interface GalleryProps<T extends Image = Image> {
  images: PhotographyImageWithMetadata[];
  id?: string;
  enableImageSelection?: boolean;
  onSelect?: EventHandler<T>;
  rowHeight?: number;
  maxItems?: number;
  margin?: number;
  defaultContainerWidth?: number;
  /** Render only the first N complete rows for the measured width. */
  maxRows?: number;
  onClick?: EventHandler<T>;
  tileViewportStyle?: StyleProp<T>;
  thumbnailStyle?: StyleProp<T>;
  tagStyle?: StyleProp<T>;
  thumbnailImageComponent?: ComponentType<ThumbnailImageProps>;
}

export interface CheckButtonProps {
  isSelected: boolean;
  isVisible: boolean;
  onClick: (event: MouseEvent<HTMLElement>) => void;
  color?: string;
  selectedColor?: string;
  hoverColor?: string;
}
