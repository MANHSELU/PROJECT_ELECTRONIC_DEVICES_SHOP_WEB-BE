const BRANDS: string[] = [
  'INTEL',
  'AMD',
  'NVIDIA',
  'ASUS',
  'MSI',
  'GIGABYTE',
  'CORSAIR',
  'KINGSTON',
  'SAMSUNG',
]

function BrandList({ hidden }: { hidden: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden}>
      {BRANDS.map((brand) => (
        <li
          key={brand}
          className="px-8 font-display text-2xl font-bold tracking-widest text-muted transition-colors hover:text-accent"
        >
          {brand}
        </li>
      ))}
    </ul>
  )
}

export default function BrandMarquee() {
  return (
    <div className="marquee border-y border-line py-4" aria-label="Các thương hiệu linh kiện">
      <div className="marquee-track">
        <BrandList hidden={false} />
        <BrandList hidden={true} />
      </div>
    </div>
  )
}
