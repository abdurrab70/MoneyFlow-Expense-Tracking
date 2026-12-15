import { Link } from 'react-router-dom';
import UserMenu from './UserMenu.jsx';

const headerLayout = "!relative !z-30 !grid !grid-cols-[minmax(0,1fr)_auto] md:!grid-cols-[minmax(0,1fr)_auto] !items-center !gap-3 md:!gap-6 !border-0 !border-b !border-solid !border-[#353C48] !bg-[#1F232B] !px-0 !py-3 !shadow-none";
const brandLayout = "!inline-flex !min-w-0 !items-center !gap-2.5 !text-[19px] !font-semibold !tracking-[-0.04em] !text-[#D8DEE9] !no-underline";

export default function AppHeader({ user, onLogout, onLogin, headerHidden = false, admin = false }) {
  return (
    <header className={`${headerLayout} ${!admin ? "md:!grid-cols-[auto_minmax(0,1fr)_auto]" : ""} app-header${headerHidden ? ' is-hidden' : ''}`}>
      <div className="!flex !min-w-0 !flex-col !items-start !gap-1.5">
        {admin ? (
          <>
            <Link className={brandLayout} to="/" aria-label="MoneyFlow home">
              <span className="!flex !h-[34px] !w-[34px] !shrink-0 !items-center !justify-center">
                <img className="!block !h-[30px] !w-[30px] !object-contain" src="/logo.svg" alt="" />
              </span>
              <span className="!text-[11px] !font-semibold !tracking-[0.12em] !text-[#A0A9B8]">MONEYFLOW ADMIN</span>
            </Link>
            <h1 className="!m-0 !text-xl !font-semibold !leading-tight !tracking-[-0.035em] !text-[#D8DEE9] md:!text-[25px]">Admin dashboard</h1>
          </>
        ) : (
          <Link className={brandLayout} to="/" aria-label="MoneyFlow home">
            <span className="!flex !h-[34px] !w-[34px] !shrink-0 !items-center !justify-center">
              <img className="!block !h-[30px] !w-[30px] !object-contain" src="/logo.svg" alt="" />
            </span>
            <strong className="!font-semibold">MoneyTrack</strong>
          </Link>
        )}
      </div>

      {!admin && (
        <nav className="!col-span-2 !row-start-2 !flex !items-center !justify-start !gap-4 md:!col-span-1 md:!col-start-2 md:!row-start-1 md:!justify-end" aria-label="Main navigation">
          {user?.role === 'admin' && (
            <Link className="!text-xs !font-semibold !text-[#A0A9B8] !no-underline hover:!text-[#90D5FF]" to="/admin">Admin</Link>
          )}
        </nav>
      )}

      <div className="!flex !items-center !justify-end !gap-2">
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
