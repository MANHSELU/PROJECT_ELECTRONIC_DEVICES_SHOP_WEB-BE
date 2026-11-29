type Brand = {
  name: string
  file: string
}

const BRANDS: Brand[] = [
  { name: 'Intel', file: 'intel' },
  { name: 'AMD', file: 'amd' },
  { name: 'NVIDIA', file: 'nvidia' },
  { name: 'ASUS', file: 'asus' },
  { name: 'MSI', file: 'msi' },
  { name: 'Corsair', file: 'corsair' },
  { name: 'Kingston', file: 'kingston' },
  { name: 'Samsung', file: 'samsung' },
  { name: 'Seagate', file: 'seagate' },
  { name: 'Razer', file: 'razer' },
]

function BrandLogo({ brand }: { brand: Brand }) {
  const url = 'url(/brands/' + brand.file + '.svg)'
  const style = { maskImage: url, WebkitMaskImage: url }
  return <span className="brand-logo" style={style} role="img" aria-label={brand.name} />
}

function BrandList({ hidden }: { hidden: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden}>
      {BRANDS.map((brand) => (
        <li key={brand.file} className="px-8 text-muted transition-colors hover:text-accent">
          <BrandLogo brand={brand} />
        </li>
      ))}
    </ul>
  )
}

export default function BrandMarquee() {
  return (
    <div className="marquee border-y border-line py-5" aria-label="Các thương hiệu linh kiện">
      <div className="marquee-track">
        <BrandList hidden={false} />
        <BrandList hidden={true} />
      </div>
    </div>
  )
}
