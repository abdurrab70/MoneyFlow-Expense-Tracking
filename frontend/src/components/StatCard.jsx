export default function StatCard({ label, value, icon: Icon, tone = 'green', hint }) {
  return (
    <div className="panel stat-card !relative !flex !min-h-[116px] !min-w-0 !flex-col !justify-start !overflow-hidden !border !border-solid !border-[#414957] !border-r-0 !bg-[#292E38] !p-[14px_16px] !shadow-none max-[760px]:!min-h-[108px] max-[760px]:!p-[12px]">
      <div className="stat-top !mb-0 !flex !min-w-0 !items-start !justify-between !gap-3 !text-[14px] !font-semibold !leading-[1.4] !text-[#A0A9B8] max-[700px]:!gap-2">
        <span className="muted !block !min-w-0 !flex-1 !pt-[2px] !text-[14px] !font-semibold !leading-[1.4] !text-[#A0A9B8] max-[700px]:!pt-1 max-[700px]:!text-[12px] max-[700px]:!font-semibold max-[700px]:!leading-[1.4]">
          {label}
        </span>
        <span className={`stat-icon ${tone} !ml-auto !grid !h-8 !w-8 !shrink-0 !flex-none !place-items-center !bg-[#323845] !text-[#B9C9CD] max-[700px]:!h-[30px] max-[700px]:!w-[30px]`}>
          <Icon size={18} />
        </span>
      </div>
      <strong className="stat-value !mt-[10px] !mb-[3px] !flex !min-w-0 !items-center !gap-[2px] ![overflow-wrap:anywhere] !text-[clamp(19px,2vw,24px)] !font-bold !leading-[1.3] !text-[#D8DEE9] max-[560px]:!text-[clamp(17px,4.8vw,21px)]">
        {value}
      </strong>
      {hint && (
        <span className="muted stat-hint !mt-0 !text-[11px] !leading-[1.5] !text-[#A0A9B8]">
          {hint}
        </span>
      )}
    </div>
  );
}
