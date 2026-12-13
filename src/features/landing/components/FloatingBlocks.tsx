import {
  DiamondIcon,
  EmeraldIcon,
  GrassBlockIcon,
  HeartIcon,
  PickaxeIcon,
  TntIcon,
} from "../PixelIcons";

export default function FloatingBlocks() {
  return (
    <>
      <span className="lp-float-block lp-float-block-1" aria-hidden>
        <GrassBlockIcon size={40} />
      </span>
      <span className="lp-float-block lp-float-block-2" aria-hidden>
        <DiamondIcon size={36} />
      </span>
      <span className="lp-float-block lp-float-block-3" aria-hidden>
        <EmeraldIcon size={34} />
      </span>
      <span className="lp-float-block lp-float-block-4" aria-hidden>
        <TntIcon size={38} />
      </span>
      <span className="lp-float-block lp-float-block-5" aria-hidden>
        <HeartIcon size={28} />
      </span>
      <span className="lp-float-block lp-float-block-6" aria-hidden>
        <PickaxeIcon size={32} />
      </span>
    </>
  );
}