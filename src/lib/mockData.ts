import type { MenuCategory, MenuItem, Table } from '@/types'

export const TABLES: Table[] = [
  // 窓際
  { id: 't1', name: 'A-1', capacity: 2, status: 'available', section: '窓際' },
  { id: 't2', name: 'A-2', capacity: 2, status: 'available', section: '窓際' },
  { id: 't3', name: 'A-3', capacity: 4, status: 'available', section: '窓際' },
  { id: 't4', name: 'A-4', capacity: 4, status: 'available', section: '窓際' },
  // 中央
  { id: 't5', name: 'B-1', capacity: 4, status: 'available', section: '中央' },
  { id: 't6', name: 'B-2', capacity: 4, status: 'available', section: '中央' },
  { id: 't7', name: 'B-3', capacity: 6, status: 'available', section: '中央' },
  { id: 't8', name: 'B-4', capacity: 6, status: 'available', section: '中央' },
  // 個室
  { id: 't9',  name: 'C-1', capacity: 8, status: 'available', section: '個室' },
  { id: 't10', name: 'C-2', capacity: 8, status: 'available', section: '個室' },
]

export const MENU_CATEGORIES: MenuCategory[] = [
  { id: 'cat1', name: 'ドリンク',    displayOrder: 1 },
  { id: 'cat2', name: 'アルコール',  displayOrder: 2 },
  { id: 'cat3', name: 'フード',      displayOrder: 3 },
  { id: 'cat4', name: 'デザート',    displayOrder: 4 },
]

export const MENU_ITEMS: MenuItem[] = [
  // ドリンク — イートインは消費税10%（standard）
  { id: 'm1',  categoryId: 'cat1', name: 'コーヒー',           price: 450,  taxType: 'standard', isAvailable: true },
  { id: 'm2',  categoryId: 'cat1', name: 'カフェラテ',          price: 500,  taxType: 'standard', isAvailable: true },
  { id: 'm3',  categoryId: 'cat1', name: '緑茶',               price: 400,  taxType: 'standard', isAvailable: true },
  { id: 'm4',  categoryId: 'cat1', name: 'オレンジジュース',    price: 450,  taxType: 'standard', isAvailable: true },
  { id: 'm5',  categoryId: 'cat1', name: 'コーラ',             price: 380,  taxType: 'standard', isAvailable: true },
  // アルコール — 常に10%
  { id: 'm6',  categoryId: 'cat2', name: '生ビール',            price: 600,  taxType: 'standard', isAvailable: true },
  { id: 'm7',  categoryId: 'cat2', name: 'ワイン (グラス)',      price: 700,  taxType: 'standard', isAvailable: true },
  { id: 'm8',  categoryId: 'cat2', name: 'ハイボール',          price: 550,  taxType: 'standard', isAvailable: true },
  { id: 'm9',  categoryId: 'cat2', name: 'カクテル',            price: 750,  taxType: 'standard', isAvailable: true },
  { id: 'm10', categoryId: 'cat2', name: '梅酒ソーダ',          price: 600,  taxType: 'standard', isAvailable: true },
  // フード — イートインは10%
  { id: 'm11', categoryId: 'cat3', name: 'ペペロンチーノ',      price: 1100, taxType: 'standard', isAvailable: true },
  { id: 'm12', categoryId: 'cat3', name: 'マルゲリータ',        price: 1400, taxType: 'standard', isAvailable: true },
  { id: 'm13', categoryId: 'cat3', name: 'シーザーサラダ',      price: 750,  taxType: 'standard', isAvailable: true },
  { id: 'm14', categoryId: 'cat3', name: 'ミネストローネ',      price: 550,  taxType: 'standard', isAvailable: true },
  { id: 'm15', categoryId: 'cat3', name: 'チーズバーガー',      price: 1200, taxType: 'standard', isAvailable: true },
  // デザート — イートインは10%
  { id: 'm16', categoryId: 'cat4', name: 'チーズケーキ',        price: 650,  taxType: 'standard', isAvailable: true },
  { id: 'm17', categoryId: 'cat4', name: 'バニラアイス',        price: 480,  taxType: 'standard', isAvailable: true },
  { id: 'm18', categoryId: 'cat4', name: 'ティラミス',          price: 700,  taxType: 'standard', isAvailable: true },
]
