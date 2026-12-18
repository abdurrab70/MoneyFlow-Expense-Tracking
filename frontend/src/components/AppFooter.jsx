import { Github, MessageCircle, Linkedin, Mail } from 'lucide-react';

const socialLinks = [
  { label: 'GitHub', href: 'https://github.com/abdurrab70', icon: Github, color: '!text-[#F0F3F8]' },
  { label: 'WhatsApp', href: 'https://wa.me/abdur_rab2001', icon: MessageCircle, color: '!text-[#25D366]' },
  { label: 'Discord', href: 'https://www.discord.com/users/1513803127663366287', image: '/discord-logo.svg', color: '!text-[#5865F2]' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/md-abdur-rab-90b110185', icon: Linkedin, color: '!text-[#0A66C2]' },
  { label: 'Gmail', href: 'https://mail.google.com/mail/?view=cm&fs=1&to=cse.abdur.rab%40gmail.com', icon: Mail, color: '!text-[#EA4335]' },
];

export default function AppFooter() {
  return (
    <footer className="app-footer !mt-1 !flex !min-h-[58px] !items-center !justify-between !gap-[18px] !border-0 !border-t !border-solid !border-[#414957] !bg-[#1F232B] !py-2 !text-[#A0A9B8]">
      <div className="!flex !min-w-0 !flex-col !items-start !gap-[5px] max-[640px]:!items-center max-[640px]:!text-center">
        <div className="!inline-flex !items-center !gap-[10px]">
          <span className="!grid !h-[30px] !w-[30px] !shrink-0 !place-items-center">
            <img
              className="!h-[26px] !w-[26px] !object-contain"
              src="/logo.svg"
              alt=""
            />
          </span>
          <strong className="!text-[14px] !font-semibold !tracking-[-0.03em] !text-[#D8DEE9]">
            MoneyTrack
          </strong>
        </div>
        <span className="!text-[11px] !leading-[1.5] !text-[#A0A9B8]">
          © 2026–{new Date().getFullYear()} MoneyTrack. All rights reserved.
        </span>
      </div>

      <nav
        className="!flex !min-w-0 !flex-wrap !items-center !justify-end !gap-[9px] max-[640px]:!w-full max-[640px]:!justify-center max-[640px]:!text-center max-[380px]:!gap-[7px]"
        aria-label="Social links"
      >
        {socialLinks.map(({ label, href, icon: Icon, image, color }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={label}
            title={label}
            className={`!grid !h-[32px] !w-[32px] !shrink-0 !place-items-center !border !border-[#414957] !bg-[#292E38] !no-underline !transition-colors hover:!border-[#697587] hover:!bg-[#323845] ${color}`}
          >
            {image ? (
              <img
                className="!h-[19px] !w-[19px] !object-contain"
                src={image}
                alt=""
              />
            ) : (
              <Icon size={18} strokeWidth={2} />
            )}
          </a>
        ))}
      </nav>
    </footer>
  );
}
