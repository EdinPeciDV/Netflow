import './Skeleton.css';

type SkeletonVariant = 'text' | 'card' | 'chart' | 'row';

interface SkeletonProps {
  variant?: SkeletonVariant;
  width?: string;
  height?: string;
  count?: number;
}

export default function Skeleton({
  variant = 'text',
  width,
  height,
  count = 1,
}: SkeletonProps) {
  const style: React.CSSProperties = {};
  if (width) style.width = width;
  if (height) style.height = height;

  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className={`skeleton skeleton--${variant}`}
          style={style}
        />
      ))}
    </>
  );
}
