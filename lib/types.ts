export type Wish = {
  id: number
  nickname: string
  message: string
  x: number
  y: number
  z: number
  rotation: number
  createdAt: string
}

export type WishesResponse = {
  wishes: Wish[]
  total: number
}

export const NICKNAME_MAX = 24
export const MESSAGE_MAX = 300
