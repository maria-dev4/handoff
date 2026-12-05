export default function Avatar({ name, src, size = 36 }) {
  const initials =
    (name || "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?";

  if (src) {
    return (
      <img
        src={src}
        alt={name || "Profile picture"}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="rounded-full object-cover ring-1 ring-line"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full bg-teal-tint font-semibold text-teal-deep"
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {initials}
    </span>
  );
}
