import Image from 'next/image'

export default function BrandLogo({
  compact = false,
  inverse = false,
}: {
  compact?: boolean
  inverse?: boolean
}) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className={`relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-[10px] ${
          inverse ? 'bg-white' : 'bg-[#022635]'
        }`}
      >
        <span
          className={`text-[13px] font-black tracking-[-0.16em] ${
            inverse ? 'text-[#022635]' : 'text-white'
          }`}
        >
          O
        </span>
        <span
          className={`absolute bottom-1 right-1 size-1.5 rounded-full ${
            inverse ? 'bg-[#2f7cab]' : 'bg-[#73b4da]'
          }`}
        />
      </div>
      {!compact && (
        <Image
          src="/brand/ocivo-wordmark.png"
          alt="Ocivo"
          width={112}
          height={26}
          className={`h-[25px] w-auto object-contain ${inverse ? 'brightness-0 invert' : ''}`}
          priority
          unoptimized
        />
      )}
    </div>
  )
}
