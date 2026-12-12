// https://app.quicktype.io/?l=ts

export interface MomentResult {
  code: number
  message: string
  ttl: number
  data: Data
}

interface Data {
  has_more: boolean
  items: DataItem[]
  offset: string
  update_baseline: string
  update_num: number
}

export interface DataItem {
  basic: Basic
  id_str: string
  modules: Modules
  type: ItemType
  visible: boolean
}

interface Basic {
  comment_id_str: string
  comment_type: number
  like_icon: LikeIcon
  rid_str: string
}

interface LikeIcon {
  action_url: string
  end_url: string
  id: number
  start_url: string
}

interface Modules {
  module_author: ModuleAuthor
  module_dynamic: ModuleDynamic
  module_more: ModuleMore
  module_stat: ModuleStat
  module_interaction?: ModuleInteraction
}

interface ModuleAuthor {
  avatar?: Avatar
  face: string
  face_nft: boolean
  following: boolean
  jump_url: string
  label: ModuleAuthorLabel
  mid: number
  name: string
  official_verify?: OfficialVerify
  pendant?: Pendant
  pub_action: PubAction
  pub_location_text?: string
  pub_time: string
  pub_ts: number
  type: ModuleAuthorType
  vip?: Vip
  decorate?: Decorate
}

interface Avatar {
  container_size: ContainerSize
  fallback_layers: FallbackLayers
  mid: string
  layers?: AvatarLayer[]
}

interface ContainerSize {
  height: number
  width: number
}

interface FallbackLayers {
  is_critical_group: boolean
  layers: FallbackLayersLayer[]
}

interface FallbackLayersLayer {
  general_spec: GeneralSpec
  layer_config: LayerConfig
  resource: PurpleResource
  visible: boolean
}

interface GeneralSpec {
  pos_spec: PosSpec
  render_spec: RenderSpec
  size_spec: ContainerSize
}

interface PosSpec {
  axis_x: number
  axis_y: number
  coordinate_pos: number
}

interface RenderSpec {
  opacity: number
}

interface LayerConfig {
  is_critical?: boolean
  tags: Tags
}

interface Tags {
  AVATAR_LAYER?: Layer
  GENERAL_CFG?: GeneralCFG
  ICON_LAYER?: Layer
  PENDENT_LAYER?: Layer
}

interface Layer {
}

interface GeneralCFG {
  config_type: number
  general_config: GeneralConfig
}

interface GeneralConfig {
  web_css_style: WebCSSStyle
}

interface WebCSSStyle {
  borderRadius: BorderRadius
  'background-color'?: BackgroundColor
  border?: Border
  boxSizing?: BoxSizing
}

enum BackgroundColor {
  RGB255255255 = 'rgb(255,255,255)',
}

enum Border {
  The2PxSolidRGBA2552552551 = '2px solid rgba(255,255,255,1)',
}

enum BorderRadius {
  The50 = '50%',
}

enum BoxSizing {
  BorderBox = 'border-box',
}

interface PurpleResource {
  res_image: ResImage
  res_type: number
}

interface ResImage {
  image_src: ImageSrc
}

interface ImageSrc {
  placeholder?: number
  remote?: Remote
  src_type: number
  local?: number
}

interface Remote {
  bfs_style: BFSStyle
  url: string
}

enum BFSStyle {
  WidgetLayerAvatar = 'widget-layer-avatar',
}

interface AvatarLayer {
  is_critical_group?: boolean
  layers: LayerLayer[]
}

interface LayerLayer {
  general_spec: GeneralSpec
  layer_config: LayerConfig
  resource: FluffyResource
  visible: boolean
}

interface FluffyResource {
  res_image?: ResImage
  res_type: number
  res_animation?: ResAnimation
}

interface ResAnimation {
  webp_src: WebpSrc
}

interface WebpSrc {
  remote: Remote
  src_type: number
}

interface Decorate {
  card_url: string
  fan: Fan
  id: number
  jump_url: string
  name: string
  type: number
}

interface Fan {
  color: string
  is_fan: boolean
  num_str: string
  number: number
}

enum ModuleAuthorLabel {
  Empty = '',
  番剧 = '番剧',
}

interface OfficialVerify {
  desc: string
  type: number
}

interface Pendant {
  expire: number
  image: string
  image_enhance: string
  image_enhance_frame: string
  n_pid: number
  name: Name
  pid: number
}

enum Name {
  Empty = '',
  EveOneCat2 = 'EveOneCat2',
}

enum PubAction {
  投稿了视频 = '投稿了视频',
  更新了 = '更新了',
}

enum ModuleAuthorType {
  AuthorTypeNormal = 'AUTHOR_TYPE_NORMAL',
  AuthorTypePgc = 'AUTHOR_TYPE_PGC',
}

interface Vip {
  avatar_subscript: number
  avatar_subscript_url: string
  due_date: number
  label: LabelClass
  nickname_color: Color
  status: number
  theme_type: number
  type: number
}

interface LabelClass {
  bg_color: Color
  bg_style: number
  border_color: string
  img_label_uri_hans: string
  img_label_uri_hans_static: string
  img_label_uri_hant: string
  img_label_uri_hant_static: string
  label_theme: LabelTheme
  path: string
  text: LabelText
  text_color: TextColorEnum
  use_img_label: boolean
}

enum Color {
  Empty = '',
  Fb7299 = '#FB7299',
}

enum LabelTheme {
  AnnualVip = 'annual_vip',
  Empty = '',
  TenAnnualVip = 'ten_annual_vip',
}

enum LabelText {
  Empty = '',
  十年大会员 = '十年大会员',
  年度大会员 = '年度大会员',
}

enum TextColorEnum {
  Empty = '',
  Ffffff = '#FFFFFF',
}

interface ModuleDynamic {
  additional: null
  desc: ModuleDynamicDesc | null
  major: Major
  topic: Topic | null
}

interface ModuleDynamicDesc {
  rich_text_nodes: PurpleRichTextNode[]
  text: string
}

interface PurpleRichTextNode {
  orig_text: string
  text: string
  type: string
}

interface Major {
  archive?: Archive
  type: MajorType
  pgc?: Pgc
}

interface Archive {
  aid: string
  badge: Badge
  bvid: string
  cover: string
  desc: string
  disable_preview: number
  duration_text: string
  jump_url: string
  stat: Stat
  title: string
  type: number
}

interface Badge {
  bg_color: Color
  color: TextColorEnum
  icon_url?: null
  text: BadgeText
}

enum BadgeText {
  投稿视频 = '投稿视频',
  番剧 = '番剧',
}

interface Stat {
  danmaku: string
  play: string
}

interface Pgc {
  badge: Badge
  cover: string
  epid: number
  jump_url: string
  season_id: number
  stat: Stat
  sub_type: number
  title: string
  type: number
}

enum MajorType {
  MajorTypeArchive = 'MAJOR_TYPE_ARCHIVE',
  MajorTypePgc = 'MAJOR_TYPE_PGC',
}

interface Topic {
  id: number
  jump_url: string
  name: string
}

interface ModuleInteraction {
  items: ModuleInteractionItem[]
}

interface ModuleInteractionItem {
  desc: ItemDesc
  type: number
}

interface ItemDesc {
  rich_text_nodes: FluffyRichTextNode[]
  text: string
}

interface FluffyRichTextNode {
  orig_text: string
  rid?: string
  text: string
  type: string
  emoji?: Emoji
}

interface Emoji {
  icon_url: string
  size: number
  text: string
  type: number
}

interface ModuleMore {
  three_point_items: ThreePointItem[]
}

interface ThreePointItem {
  label: ThreePointItemLabel
  type: ThreePointItemType
}

enum ThreePointItemLabel {
  举报 = '举报',
  取消关注 = '取消关注',
}

enum ThreePointItemType {
  ThreePointFollowing = 'THREE_POINT_FOLLOWING',
  ThreePointReport = 'THREE_POINT_REPORT',
}

interface ModuleStat {
  comment: Comment
  forward: Comment
  like: Like
}

interface Comment {
  count: number
  forbidden: boolean
}

interface Like {
  count: number
  forbidden: boolean
  status: boolean
}

enum ItemType {
  DynamicTypeAV = 'DYNAMIC_TYPE_AV',
  DynamicTypePgcUnion = 'DYNAMIC_TYPE_PGC_UNION',
}
