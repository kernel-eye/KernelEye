import Link from "next/link";

/**
 * KernelEye mark: an almond eye whose pupil is a pointy-top (Kubernetes-style) hexagon,
 * i.e. the cluster seen from the kernel. Same geometry as src/assets/kerneleye-mark.svg.
 * The outline uses the text colour and the pupil the brand yellow (.logo-* in globals.css).
 */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <path
        className="logo-lid"
        d="M2 16C6 8.5 11 5 16 5s10 3.5 14 11c-4 7.5-9 11-14 11S6 23.5 2 16Z"
        fill="none"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path className="logo-pupil" d="M16 9.5l5.6 3.25v6.5L16 22.5l-5.6-3.25v-6.5Z" />
    </svg>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="KernelEye home">
      <LogoMark />
      <span>
        Kernel<b>Eye</b>
      </span>
    </Link>
  );
}
