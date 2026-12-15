import {
  Github,
  MessageCircle,
  Linkedin,
  Mail,
} from "lucide-react";

const socialLinks = [
  {
    label: "GitHub",
    href: "https://github.com/abdurrab70",
    icon: Github,
    color: "text-[#F0F3F8]",
  },
  {
    label: "WhatsApp",
    href: "https://wa.me/abdur_rab2001",
    icon: MessageCircle,
    color: "text-[#25D366]",
  },
  {
    label: "Discord",
    href: "https://www.discord.com/users/1513803127663366287",
    image: "/discord-logo.svg",
    color: "text-[#5865F2]",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/md-abdur-rab-90b110185",
    icon: Linkedin,
    color: "text-[#0A66C2]",
  },
  {
    label: "Gmail",
    href: "https://mail.google.com/mail/?view=cm&fs=1&to=cse.abdur.rab%40gmail.com",
    icon: Mail,
    color: "text-[#EA4335]",
  },
];

export default function AppFooter() {
  return (
    <footer
      className="!mt-3 !flex !w-[calc(100%+2*clamp(24px,5.2vw,84px))] !min-w-0 !-mx-[clamp(24px,5.2vw,84px)] !flex-wrap !items-center !justify-between !gap-[18px] !border-0 !border-t !border-solid !border-[#353C48] !bg-[#1F232B] !px-[clamp(24px,5.2vw,84px)] !py-[14px] !text-[#A0A9B8] max-[980px]:!w-[calc(100%+2*clamp(20px,4vw,38px))] max-[980px]:!-mx-[clamp(20px,4vw,38px)] max-[980px]:!px-[clamp(20px,4vw,38px)] max-[640px]:!w-[calc(100%+32px)] max-[640px]:!-mx-4 max-[640px]:!flex-col max-[640px]:!items-start max-[640px]:!gap-3 max-[640px]:!px-4 max-[380px]:!w-[calc(100%+24px)] max-[380px]:!-mx-3 max-[380px]:!px-3"
    >
      <div className="!flex !min-w-0 !flex-wrap !items-center !gap-x-[18px] !gap-y-3 max-[640px]:!w-full max-[640px]:!flex-col max-[640px]:!items-start max-[640px]:!gap-2">
        <div className="!inline-flex !shrink-0 !items-center !gap-[9px]">
          <span className="!grid !h-[34px] !w-[34px] !shrink-0 !place-items-center">
            <img className="!h-[30px] !w-[30px] !object-contain" src="/logo.svg" alt="" />
          </span>
          <strong className="!text-sm !font-semibold !text-[#D8DEE9]">MoneyTrack</strong>
        </div>
        <span className="!text-xs !text-[#A0A9B8] max-[640px]:!text-[11px]">
          © 2026–{new Date().getFullYear()} MoneyTrack. All rights reserved.
        </span>
      </div>

      <nav className="!flex !min-w-0 !flex-wrap !items-center !justify-end !gap-2 max-[640px]:!w-full max-[640px]:!justify-start" aria-label="Social links">
        {socialLinks.map(({ label, href, icon: Icon, image, color }) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noreferrer"
            aria-label={label}
            title={label}
            className={`!grid !h-9 !w-9 !shrink-0 !place-items-center !border !border-[#414957] !bg-[#292E38] !text-current !no-underline !transition-colors hover:!border-[#697587] hover:!bg-[#323845] ${color}`}
          >
            {image ? (
              <img className="!h-5 !w-5 !object-contain" src={image} alt="" />
            ) : (
              <Icon size={18} strokeWidth={2} />
            )}
          </a>
        ))}
      </nav>
    </footer>
  );
}
