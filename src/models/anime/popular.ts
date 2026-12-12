export interface PopularAnimeResult {
  code: number
  message: string
  result: Result
}

interface Result {
  list: List[]
  note: string
}

export interface List {
  badge: string
  badge_info: BadgeInfo
  badge_type: number
  copyright: string
  cover: string
  enable_vt: boolean
  icon_font: IconFont
  new_ep: NewEp
  rank: number
  rating: string
  season_id: number
  ss_horizontal_cover: string
  stat: Stat
  title: string
  url: string
}

interface BadgeInfo {
  bg_color: string
  bg_color_night: string
  text: string
}

interface IconFont {
  name: string
  text: string
}

interface NewEp {
  cover: string
  index_show: string
}

interface Stat {
  danmaku: number
  follow: number
  series_follow: number
  view: number
}
