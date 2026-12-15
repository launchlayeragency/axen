import Link from "next/link";

export function AppFooter() {
  return (
    <footer className="footer app-footer">
      <Link href="/" className="logo" aria-label="AXENTRALAB home">
        <span className="logo-mark" aria-hidden="true"><i /><i /><i /></span>
        <span className="logo-text"><strong>AXENTRA</strong><b>LAB</b><small>Premium Trading Technology</small></span>
      </Link>
      <nav><Link href="/">Home</Link><i /><Link href="/products">Bot Marketplace</Link><i /><Link href="/about">About Us</Link><i /><Link href="/help">Support</Link><i /><Link href="/terms">Legal</Link><i /><Link href="/contact">Contact</Link></nav>
      <small className="copyright">© 2026 AxentraLab. All rights reserved.</small>
    </footer>
  );
}
