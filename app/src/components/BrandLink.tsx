import Image from 'next/image'
import Link from 'next/link'
import logo from '../../assets/brand/logo.png'
import icon from '../../assets/brand/icon.png'

export default function BrandLink() {
  return (
    <Link className="brand-link" href="/" aria-label="TokenRate home">
      <Image className="brand-logo" src={logo} alt="" unoptimized />
      <span className="brand-dark" aria-hidden="true">
        <Image src={icon} alt="" unoptimized />
        <span>Token<span className="brand-rate">Rate</span></span>
      </span>
    </Link>
  )
}
