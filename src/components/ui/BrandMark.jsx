/** Biểu tượng thương hiệu (mây + mặt trời), size: cạnh ô vuông (px). */
export default function BrandMark({ size = 36 }) {
  return (
    <span className="brand-mark" style={{ width: size, height: size }}>
      <svg width={size * 0.58} height={size * 0.58} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.2 9.1 4.5 4.5 0 0 0 7 18z"
          fill="currentColor"
        />
        <circle cx="17" cy="6" r="2.2" fill="currentColor" opacity="0.75" />
      </svg>
    </span>
  );
}
