import Image from "next/image";
import Link from "next/link";
import mark from "@/assets/logo-mark.png";

/**
 * The round "Я" mark beside the wide Archivo wordmark and the outlined BOX chip.
 * (The script wordmark in brand/ has a solid white background, so it can't sit on the slate header.)
 */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap" aria-label="RemPham'Ly Box home">
      <Image src={mark} alt="" width={34} height={34} priority className="h-[30px] w-[30px] sm:h-[34px] sm:w-[34px]" />
      <span className="font-wide text-[14px] font-extrabold tracking-[.02em] uppercase [font-stretch:125%] sm:text-[16px]">RemPham&apos;Ly</span>
      <span className="font-wide border-[1.5px] border-current px-[5px] py-[3px] text-[8px] leading-none font-bold tracking-[.12em] uppercase [font-stretch:125%] sm:text-[10px]">Box</span>
    </Link>
  );
}
