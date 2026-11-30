import Image from "next/image";
export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <Image src="/images/casamalabar.png" alt="" width={105} height={105} />
    </span>
  );
}
