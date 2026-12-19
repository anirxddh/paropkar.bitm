import Image from "next/image";
import logo from "../../../public/Birla_Institute_of_Technology_Mesra.png";
import { campuses } from "./data";

// Static import: Next reads the size at build time and serves a resized copy.
function Logo() {
  return (
    <Image
      src={logo}
      alt="Birla Institute of Technology, Mesra"
      sizes="(min-width: 640px) 96px, 72px"
      className="size-[72px] shrink-0 object-contain sm:size-24"
    />
  );
}

// One official logo, then the five campus names scrolling. The list is doubled so the
// marquee loops seamlessly (it moves -50%, i.e. exactly one copy).
export function CampusStrip() {
  const loop = [...campuses, ...campuses];

  return (
    <section aria-label="Campuses" className="border-y border-line py-7">
      <p className="mb-5 text-center font-mono text-small tracking-[0.16em] text-ink-soft uppercase">
        Built for students of
      </p>

      <div className="mx-auto flex max-w-[1180px] items-center gap-6 px-[clamp(1.25rem,5vw,3rem)]">
        <Logo />
        <div className="group relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
          <ul className="flex w-max animate-marquee gap-14 group-hover:[animation-play-state:paused] max-sm:gap-8">
            {loop.map((c, i) => (
              <li
                key={i}
                aria-hidden={i >= campuses.length}
                className="flex items-center gap-2.5 font-mono text-[clamp(0.95rem,2vw,1.35rem)] font-bold whitespace-nowrap text-ink-soft/70"
              >
                <span className="text-marigold">/</span> BIT {c.toUpperCase()}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
