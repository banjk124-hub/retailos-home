import type { DepartmentId } from '../domain/department';

export type DepartmentConfig = {
  id: DepartmentId;
  label: string;
  shortLabel: string;
  tagline: string;
  motion: string;
  greeting: string;
};

export const DEPARTMENTS: DepartmentConfig[] = [
  { id: 'fmcg', label: 'FMCG', shortLabel: 'FMCG', tagline: 'Hàng tiêu dùng nhanh', motion: 'pulse', greeting: 'Sẵn sàng cho nhịp vận hành hôm nay.' },
  { id: 'fresh', label: 'FRESH', shortLabel: 'FRESH', tagline: 'Thực phẩm tươi sống', motion: 'bloom', greeting: 'Tươi mới trong từng thao tác.' },
  { id: 'softline', label: 'SOFTLINE', shortLabel: 'SOFTLINE', tagline: 'Thời trang & hàng mềm', motion: 'drift', greeting: 'Mọi danh mục trong tầm kiểm soát.' },
  { id: 'homeline', label: 'HOMELINE', shortLabel: 'HOMELINE', tagline: 'Gia dụng & hàng nhà cửa', motion: 'orbit', greeting: 'Sắp xếp công việc thật nhẹ nhàng.' },
  { id: 'warehouse', label: 'WARE HOUSE', shortLabel: 'WARE HOUSE', tagline: 'Kho tổng & giao nhận', motion: 'slide', greeting: 'Theo dõi luồng hàng rõ ràng hơn.' },
  { id: 'pg', label: 'PG', shortLabel: 'PG', tagline: 'Nhân sự đại diện nhãn hàng', motion: 'pulse', greeting: 'Sẵn sàng phối hợp cùng đội ngũ cửa hàng.' },
];

export function getDepartment(id: DepartmentId | string | undefined): DepartmentConfig | undefined {
  return DEPARTMENTS.find((department) => department.id === id || department.label === id);
}
