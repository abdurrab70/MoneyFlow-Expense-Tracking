import { Link } from 'react-router-dom';
import UserMenu from './UserMenu.jsx';

const brandClass = '!inline-flex !min-w-0 !shrink-0 !items-center !gap-2.5 !text-[19px] !font-semibold !tracking-[-0.04em] !text-[#D8DEE9] !no-underline';

export default function AppHeader({ user, onLogout, onLogin, headerHidden = false, admin = false }) {
  return (
    <header
      className={`app-header !relative !z-30 !flex !min-h-[68px] !w-[calc(100%+2*clamp(24px,5.2vw,84px))] !-mx-[clamp(24px,5.2vw,84px)] !items-center !justify-between !gap-4 !border-0 !border-b !border-solid !border-[#414957] !bg-[#1F232B] !px-[clamp(24px,5.2vw,84px)] !py-3 !shadow-none max-[980px]:!w-[calc(100%+2*clamp(20px,4vw,38px))] max-[980px]:!-mx-[clamp(20px,4vw,38px)] max-[980px]:!px-[clamp(20px,4vw,38px)] max-[640px]:!w-[calc(100%+32px)] max-[640px]:!-mx-4 max-[640px]:!px-4 max-[380px]:!w-[calc(100%+24px)] max-[380px]:!-mx-3 max-[380px]:!px-3 ${headerHidden ? 'is-hidden' : ''}`}
    >
      <div className={`!flex !min-w-0 !items-center !gap-3 ${admin ? '!flex-col !items-start !gap-1.5' : ''}`}>
        <Link className={brandClass} to="/" aria-label="MoneyTrack home">
          <span className="!flex !h-[34px] !w-[34px] !shrink-0 !items-center !justify-center">
            <img className="!block !h-[30px] !w-[30px] !object-contain" src="/logo.svg" alt="" />
          </span>
          {admin ? (
            <span className="!text-[11px] !font-semibold !tracking-[0.12em] !text-[#A0A9B8]">MONEYTRACK ADMIN</span>
          ) : (
            <strong className="!font-semibold">MoneyTrack</strong>
          )}
        </Link>
        {admin && <h1 className="!m-0 !text-xl !font-semibold !leading-tight !tracking-[-0.035em] !text-[#D8DEE9] md:!text-[25px]">Admin dashboard</h1>}
      </div>

      {!admin && user && (
        <nav className="!flex !flex-1 !items-center !justify-center !gap-5 max-[640px]:!flex-none max-[640px]:!gap-1.5" aria-label="Main navigation">
          <Link className="!text-xs !font-semibold !text-[#A0A9B8] !no-underline hover:!text-[#90D5FF] max-[640px]:!text-[10px]" to="/loans">Loans</Link>
          {user.role === 'admin' && <Link className="!text-xs !font-semibold !text-[#A0A9B8] !no-underline hover:!text-[#90D5FF]" to="/admin">Admin</Link>}
        </nav>
      )}

      <div className="!ml-auto !flex !shrink-0 !items-center !justify-end !gap-2">
        {!user && !admin && (
          <button className="!rounded-lg !border !border-[#3B4655] !bg-[#292E38] !px-4 !py-2 !text-xs !font-semibold !text-[#D8DEE9] hover:!border-[#90D5FF] hover:!text-[#90D5FF]" onClick={onLogin}>
            Login
          </button>
        )}
        {user && <UserMenu user={user} onLogout={onLogout} />}
      </div>
    </header>
  );
}
