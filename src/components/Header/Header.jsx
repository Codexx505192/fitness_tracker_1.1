'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import styles from '../Header/header.module.css'

function getSeasonalTheme(date = new Date()) {
  const month = date.getMonth() + 1 // 1..12
  const day = date.getDate() // 1..31

  // Новогодний период: с 20 декабря по 10 января включительно
  const isNewYear = (month === 12 && day >= 20) || (month === 1 && day <= 10)
  if (isNewYear) {
    return 'new-year'
  }

  // Зимний период до Нового года: с 1 по 19 декабря
  const isPreNewYearWinter = month === 12 && day >= 1 && day <= 19
  if (isPreNewYearWinter) {
    return 'winter'
  }

  return 'classic'
}

function SeasonIcon({ theme, nySrc, winterSrc, wrapperClass, imgClass }) {
  if (theme === 'new-year') {
    return (
      <div className={wrapperClass}>
        <img src={nySrc} alt="" className={imgClass} />
      </div>
    )
  }

  if (theme === 'winter') {
    return (
      <div className={wrapperClass}>
        <img src={winterSrc} alt="" className={imgClass} />
      </div>
    )
  }

  return null
}

export default function Header() {
  const [openModal, setOpenModal] = useState(false)
  const [theme, setTheme] = useState('classic')
  const pathname = usePathname()

  useEffect(() => {
    // Боевой запуск по текущей дате:
    setTheme(getSeasonalTheme())

    // Для проверки зимнего периода до Нового года (1–19 декабря):
    // setTheme(getSeasonalTheme(new Date('2026-12-10')))

    // Для проверки новогоднего периода (20 декабря – 10 января):
    // setTheme(getSeasonalTheme(new Date('2026-12-31')))
  }, [])

  const logoClass =
    theme === 'new-year'
      ? styles.logoNewYear
      : theme === 'winter'
        ? styles.logoWinter
        : styles.logoClassic

  const logoText =
    theme === 'new-year'
      ? '🎄 Fitnes Trecer'
      : theme === 'winter'
        ? '❄️ Fitnes Trecer'
        : 'Fitnes Trecer'

  return (
    <header className="header_1">
      <Link href="/" className={`txt_1 ${logoClass}`}>
        {logoText}
      </Link>

      <div className="left_header">
        {/* Десктопное меню */}
        <ul className="lst_1">
          <li className="lst_itm">
            <SeasonIcon
              theme={theme}
              nySrc="/icons/itm_1.png"
              winterSrc="/icons/wn_1.png"
              wrapperClass="itm_1"
              imgClass="itm_1"
            />
            <Link
              href="/"
              className={`lnk_1 ${pathname === '/' ? 'active-link' : ''}`}
            >
              Home
            </Link>
          </li>

          <li className="lst_itm">
            <SeasonIcon
              theme={theme}
              nySrc="/icons/itm_2.png"
              winterSrc="/icons/wn_2.png"
              wrapperClass="itm_1"
              imgClass="itm_1"
            />
            <Link
              href="/video"
              className={`lnk_1 ${pathname === '/video' ? 'active-link' : ''}`}
            >
              Video
            </Link>
          </li>

          <li className="lst_itm">
            <SeasonIcon
              theme={theme}
              nySrc="/icons/itm_3.png"
              winterSrc="/icons/wn_3.png"
              wrapperClass="itm_1"
              imgClass="itm_1"
            />
            <Link
              href="/workouts"
              className={`lnk_1 ${pathname === '/workouts' ? 'active-link' : ''}`}
            >
              Workouts
            </Link>
          </li>

          <li className="lst_itm">
            <SeasonIcon
              theme={theme}
              nySrc="/icons/itm_4.png"
              winterSrc="/icons/wn_4.png"
              wrapperClass="itm_1"
              imgClass="itm_1"
            />
            <Link
              href="/stats"
              className={`lnk_1 ${pathname === '/stats' ? 'active-link' : ''}`}
            >
              Statistics
            </Link>
          </li>
        </ul>

        {/* Мобильное меню */}
        <div className="header_menu">
          <ul className={`header_list ${openModal ? 'active' : ''}`}>
            <li className="mobile_lst_itm">
              <SeasonIcon
                theme={theme}
                nySrc="/icons/itm_1.png"
                winterSrc="/icons/wn_1.png"
                wrapperClass="itm_2"
                imgClass="itm_2"
              />
              <Link
                href="/"
                className={`itm_menu ${pathname === '/' ? 'active-link' : ''}`}
                onClick={() => setOpenModal(false)}
              >
                Home
              </Link>
            </li>

            <li className="mobile_lst_itm">
              <SeasonIcon
                theme={theme}
                nySrc="/icons/itm_2.png"
                winterSrc="/icons/wn_2.png"
                wrapperClass="itm_2"
                imgClass="itm_2"
              />
              <Link
                href="/video"
                className={`itm_menu ${pathname === '/video' ? 'active-link' : ''}`}
                onClick={() => setOpenModal(false)}
              >
                Video
              </Link>
            </li>

            <li className="mobile_lst_itm">
              <SeasonIcon
                theme={theme}
                nySrc="/icons/itm_3.png"
                winterSrc="/icons/wn_3.png"
                wrapperClass="itm_2"
                imgClass="itm_2"
              />
              <Link
                href="/workouts"
                className={`itm_menu ${pathname === '/workouts' ? 'active-link' : ''}`}
                onClick={() => setOpenModal(false)}
              >
                Workouts
              </Link>
            </li>

            <li className="mobile_lst_itm">
              <SeasonIcon
                theme={theme}
                nySrc="/icons/itm_4.png"
                winterSrc="/icons/wn_4.png"
                wrapperClass="itm_2"
                imgClass="itm_2"
              />
              <Link
                href="/stats"
                className={`itm_menu ${pathname === '/stats' ? 'active-link' : ''}`}
                onClick={() => setOpenModal(false)}
              >
                Stats
              </Link>
            </li>

            <li className="close" onClick={() => setOpenModal(false)}>
              Close
            </li>
          </ul>

          <div className="menu_b" onClick={() => setOpenModal(!openModal)}>
            <img src="/icons/menu_white.png" alt="menu" />
          </div>
        </div>
      </div>
    </header>
  )
}