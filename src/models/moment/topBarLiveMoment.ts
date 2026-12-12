// https://app.quicktype.io/?l=ts

export interface TopBarLiveMomentResult {
  code: number
  message: string
  ttl: number
  data: Data
}

interface Data {
  results: number
  page: string
  pagesize: string
  list: List[]
}

interface List {
  cover: string
  face: string
  uname: string
  title: string
  roomid: number
  pic: string
  online: number
  link: string
  uid: number
  parent_area_id: number
  area_id: number
}
