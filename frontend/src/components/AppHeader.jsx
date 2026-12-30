import { Link } from "react-router-dom";
import UserMenu from "./UserMenu.jsx";

const brandClass =
  "!inline-flex !min-w-0 !shrink-0 !items-center !gap-2.5 !text-[19px] !font-semibold !tracking-[-0.04em] !text-[#D8DEE9] !no-underline";

export default function AppHeader({
  user,
  onLogout,
  onLogin,
  headerHidden = false,
  admin = false,
}) {
  return (
    <header
      className={`app-header !relative !z-30 !flex !min-h-[68px] !w-full !mx-0 !items-center !justify-between !gap-4 !border-0 !border-b !border-solid !border-[#414957] !bg-[#1F232B] !px-0 !py-0 !shadow-none ${headerHidden ? "is-hidden" : ""}`}
    >
      <div
        className={`!flex !min-w-0 !items-center !gap-3 ${admin ? "!flex-col !items-start !gap-1.5" : ""}`}
      >
        <Link className={brandClass} to="/" aria-label="MoneyFlow home">
          <span className="!flex !h-[34px] !w-[34px] !shrink-0 !items-center !justify-center">
            <img
              className="!block !h-[30px] !w-[30px] !object-contain"
              src="/logo.svg"
              alt=""
            />
          </span>
          {admin ? (
            <span className="!text-[11px] !font-semibold !tracking-[0.12em] !text-[#A0A9B8]">
              MoneyFlow ADMIN
            </span>
          ) : (
            <strong className="!font-semibold">MoneyFlow</strong>
          )}
        </Link>
        {admin && (
          <h1 className="!m-0 !text-xl !font-semibold !leading-tight !tracking-[-0.035em] !text-[#D8DEE9] md:!text-[25px]">
            Admin dashboard
          </h1>
        )}
      </div>

      <div className="!ml-auto !flex !shrink-0 !items-center !justify-end !gap-2">
        {!user && !admin && (
          <button
            className="!rounded-lg !border !border-[#3B4655] !bg-[#292E38] !px-4 !py-2 !text-xs !font-semibold !text-[#D8DEE9] hover:!border-[#90D5FF] hover:!text-[#90D5FF]"
            onClick={onLogin}
          >
            Login
          </button>
        )}
        {user && <UserMenu user={user} onLogout={onLogout} />}
      </div>
    </header>
  );
}
