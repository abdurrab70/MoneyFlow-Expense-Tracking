const socialLinks = [
  { label: 'GitHub', href: 'https://github.com/abdurrab70', image: 'https://cdn-icons-png.flaticon.com/512/3291/3291695.png' },
  { label: 'WhatsApp', href: 'https://wa.me/abdur_rab2001', image: 'https://cdn-icons-png.flaticon.com/512/3536/3536479.png' },
  { label: 'Discord', href: 'https://www.discord.com/users/1513803127663366287', image: 'https://cdn-icons-png.flaticon.com/512/5968/5968759.png' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/md-abdur-rab-90b110185', image: 'https://cdn-icons-png.flaticon.com/512/3536/3536569.png' },
  { label: 'Gmail', href: 'https://mail.google.com/mail/?view=cm&fs=1&to=cse.abdur.rab%40gmail.com', image: 'https://cdn-icons-png.flaticon.com/512/16168/16168558.png' },
];

export default function AppFooter() {
  return (
    <footer className="app-footer !mt-1 !flex !min-h-[58px] !w-full !items-center !justify-between !gap-[18px] !border-0 !border-t !border-solid !border-[#414957] !bg-[#1F232B] !px-0 !py-2 !text-[#A0A9B8]">
      <div className="footer-copy !flex !min-w-0 !flex-col !items-start !gap-[5px] max-[640px]:!items-center max-[640px]:!text-center">
        <div className="!inline-flex !items-center !gap-[10px]">
          <span className="!grid !h-[30px] !w-[30px] !shrink-0 !place-items-center">
            <img className="!h-[26px] !w-[26px] !object-contain" src="/logo.svg" alt="" />
          </span>
          <strong className="!text-[14px] !font-semibold !tracking-[-0.03em] !text-[#D8DEE9]">MoneyFlow</strong>
        </div>
        <span className="footer-copyright !inline-flex !items-center !gap-[7px] !text-[12px] !font-medium !leading-[1.5] !text-[#D8DEE9]"><span aria-hidden="true" className="copyright-mark">©</span><span>2026–{new Date().getFullYear()} MoneyFlow. All rights reserved. <a href="https://www.flaticon.com/" target="_blank" rel="noreferrer" className="footer-icon-credit">Icons by Flaticon</a></span></span>
      </div>

      <nav className="!flex !min-w-0 !flex-wrap !items-center !justify-end !gap-[9px] max-[640px]:!w-full max-[640px]:!justify-center max-[640px]:!text-center max-[380px]:!gap-[7px]" aria-label="Social links">
        {socialLinks.map(({ label, href, image }) => (
          <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}
            className="social-square-link !grid !h-[32px] !w-[32px] !shrink-0 !place-items-center !border !border-[#414957] !bg-[#292E38] !no-underline !transition-colors hover:!border-[#697587] hover:!bg-[#323845]">
            <img className="social-square-icon !h-[20px] !w-[20px] !object-contain" src={image} alt="" />
          </a>
        ))}
      </nav>
    </footer>
  );
}
