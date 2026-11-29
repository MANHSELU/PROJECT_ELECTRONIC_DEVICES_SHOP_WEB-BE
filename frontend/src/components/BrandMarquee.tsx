import type { CSSProperties } from 'react'

type Brand = {
  name: string
  file: string
  darkColor: string
  lightColor: string
}

const BRANDS: Brand[] = [
  { name: 'Intel', file: 'intel', darkColor: '#0071C5', lightColor: '#0071C5' },
  { name: 'AMD', file: 'amd', darkColor: '#ED1C24', lightColor: '#ED1C24' },
  { name: 'NVIDIA', file: 'nvidia', darkColor: '#76B900', lightColor: '#649D00' },
  { name: 'ASUS', file: 'asus', darkColor: '#E6E9F5', lightColor: '#000000' },
  { name: 'MSI', file: 'msi', darkColor: '#FF0000', lightColor: '#FF0000' },
  { name: 'Corsair', file: 'corsair', darkColor: '#E6E9F5', lightColor: '#231F20' },
  { name: 'Kingston', file: 'kingston', darkColor: '#E6E9F5', lightColor: '#000000' },
  { name: 'Samsung', file: 'samsung', darkColor: '#4F5EB8', lightColor: '#1428A0' },
  { name: 'Seagate', file: 'seagate', darkColor: '#6EBE49', lightColor: '#58983A' },
  { name: 'Razer', file: 'razer', darkColor: '#00FF00', lightColor: '#00A600' },
]

function BrandLogo({ brand }: { brand: Brand }) {
  const url = 'url(/brands/' + brand.file + '.svg)'
  const style = {
    maskImage: url,
    WebkitMaskImage: url,
    '--logo-dark': brand.darkColor,
    '--logo-light': brand.lightColor,
  } as CSSProperties
  return <span className="brand-logo" style={style} role="img" aria-label={brand.name} />
}

function BrandList({ hidden }: { hidden: boolean }) {
  return (
    <ul className="flex shrink-0 items-center" aria-hidden={hidden}>
      {BRANDS.map((brand) => (
        <li key={brand.file} className="px-8">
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
