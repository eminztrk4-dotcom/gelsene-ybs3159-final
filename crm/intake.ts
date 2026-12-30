export const interests = ['Etkinlikler','Öğrenci toplulukları','Yerel kampanyalar','Ortak yolculuk ilanları'] as const;
export const intakeStatuses = ['Yeni','İnceleniyor','Tamamlandı','İptal'] as const;
export type IntakeStatus = typeof intakeStatuses[number];
export type IntakeKind = 'registration' | 'contact';
export interface IntakeRecord {
  id:string;
  kind:IntakeKind;
  name:string;
  email:string;
  topic:string;
  message:string;
  status:IntakeStatus;
  createdAt:string;
}
