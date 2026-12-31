'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locale } from '~/i18n/locales'
import { cn } from '~/lib/utils'
import Tooltip, { TooltipProvider } from './Tooltip.tsx'

// API from https://github.com/grubersjoe/github-contributions-api
interface Contribution {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

interface Response {
  total: {
    [year: number]: number
    [year: string]: number // 'lastYear'
  }
  contributions: Array<Contribution>
}

interface ErrorData {
  error: string
}

interface Props {
  username: string
  tooltipEnabled: boolean
  locale?: Locale
}

// ERROR图案配置
const ERROR_PATTERN = [
  [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
  [1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1],
] as const

const DATE_LOCALE_TAG: Record<Locale, string> = {
  'zh-cn': 'zh-CN',
  'zh-tw': 'zh-TW',
  en: 'en-US',
}

function detectDocumentLocale(): Locale {
  if (typeof document === 'undefined') return 'zh-cn'
  const raw = (document.documentElement.lang || '').toLowerCase()
  if (raw.startsWith('en')) return 'en'
  if (raw === 'zh-tw' || raw === 'zh-hk' || raw === 'zh-hant') return 'zh-tw'
  return 'zh-cn'
}

function formatContributionTooltip(date: string, count: number, activeLocale: Locale): string {
  const parsed = new Date(date)
  const formattedDate = Number.isNaN(parsed.getTime())
    ? date
    : parsed.toLocaleDateString(DATE_LOCALE_TAG[activeLocale], {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
      })

  if (activeLocale === 'en') {
    const label = count === 0 ? 'Rest day 🪴' : count === 1 ? '1 contribution 💤' : `${count} contributions`
    return `${formattedDate} — ${label}`
  }

  if (activeLocale === 'zh-tw') {
    const label = count === 0 ? '休息日 🪴' : count === 1 ? '1 次貢獻 💤' : `${count} 次貢獻`
    return `${formattedDate} — ${label}`
  }

  const label = count === 0 ? '休息日 🪴' : count === 1 ? '1 次贡献 💤' : `${count} 次贡献`
  return `${formattedDate} — ${label}`
}

// 生成ERROR贡献数据
function generateErrorContributions(): Response {
  const contributions = Array.from({ length: 371 }, (_, index): Contribution => {
    const weekIndex = Math.floor(index / 7)
    const dayIndex = index % 7

    // 计算居中位置
    const patternStartWeek = Math.floor((53 - 19) / 2)
    const patternStartRow = Math.floor((7 - 5) / 2)
    const relativeWeek = weekIndex - patternStartWeek
    const relativeRow = dayIndex - patternStartRow

    let count = 0
    if (relativeWeek >= 0 && relativeWeek < 19 && relativeRow >= 0 && relativeRow < 5) {
      count = ERROR_PATTERN[relativeRow]?.[relativeWeek] === 1 ? 10 : 0 // 10表示最深色
    }

    return {
      date: '1',
      count,
      level: 0,
    }
  })

  return {
    contributions,
    total: {
      lastYear: 0,
    },
  }
}

// 生成默认占位数据
function generatePlaceholderContributions(): Response {
  const contributions = Array.from(
    { length: 371 },
    (_, index): Contribution => ({
      date: new Date(Date.now() - (371 - index) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      count: 0,
      level: 0,
    })
  )

  return {
    contributions,
    total: {
      lastYear: 0,
    },
  }
}

async function fetchContributions(username: string): Promise<Response> {
  const response = await fetch(`https://github-contributions-api.jogruber.de/v4/${username}?y=last`)
  const data: Response | ErrorData = await response.json()

  if (!response.ok) {
    throw Error(`Fetching GitHub contribution data for "${username}" failed: ${(data as ErrorData).error}`)
  }

  return data as Response
}

export default function GithubContributions({ username, tooltipEnabled, locale }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [data, setData] = useState<Response | null>(generatePlaceholderContributions())
  const [errorVisible, setErrorVisible] = useState(true)
  const [detectedLocale, setDetectedLocale] = useState<Locale>(locale ?? 'zh-cn')

  useEffect(() => {
    if (locale) {
      setDetectedLocale(locale)
      return
    }
    const syncLocale = () => setDetectedLocale(detectDocumentLocale())
    syncLocale()
    document.addEventListener('astro:page-load', syncLocale)
    return () => document.removeEventListener('astro:page-load', syncLocale)
  }, [locale])

  const activeLocale = locale ?? detectedLocale

  const scrollToRight = useCallback(() => {
    if (containerRef.current) {
      containerRef.current.scrollLeft = containerRef.current.scrollWidth
    }
  }, [])

  const fetchData = useCallback(() => {
    fetchContributions(username)
      .then(setData)
      .then(scrollToRight)
      .then(() => {
        setErrorVisible(false)
      })
      .catch(() => {
        setData(generateErrorContributions())
      })
  }, [username, scrollToRight])

  useEffect(fetchData, [fetchData])

  // 将贡献数据按周分组
  const weeks =
    data?.contributions.reduce<Contribution[][]>((acc, day, index) => {
      const weekIndex = Math.floor(index / 7)
      if (!acc[weekIndex]) {
        acc[weekIndex] = []
      }
      acc[weekIndex].push(day)
      return acc
    }, []) || []

  return (
    <TooltipProvider>
      <div ref={containerRef} className="grid grid-flow-col gap-1 overflow-x-auto py-2 px-2 max-md:px-0 scroll-smooth">
        {weeks.map((week, weekIndex) => (
          <div key={weekIndex} className="grid grid-rows-7 gap-1">
            {week.map((contribution, dayIndex) => {
              const { date, count } = contribution
              const tooltipContent = formatContributionTooltip(date, count, activeLocale)

              return (
                <Tooltip key={dayIndex} content={tooltipContent} disabled={!tooltipEnabled || errorVisible}>
                  <div
                    className={cn(
                      'size-2 relative transition-colors duration-500 rounded-[1px]',
                      count === 0
                        ? 'bg-zinc-200/70 dark:bg-zinc-900'
                        : count < 5
                          ? 'bg-zinc-400/70 dark:bg-zinc-700'
                          : count < 10
                            ? 'bg-zinc-500'
                            : 'bg-zinc-900 dark:bg-zinc-50'
                    )}
                  />
                </Tooltip>
              )
            })}
          </div>
        ))}
      </div>
    </TooltipProvider>
  )
}
