export const pageNames = {
  ads:'Reklam Yönetimi', directory:'İşletme ve Topluluklar', overview:'Genel Bakış', customers:'Kullanıcılar',
  marketing:'Pazarlama', events:'Etkinlikler', followers:'Takipçiler', calendar:'Takvim', announcements:'Duyurular', service:'Destek ve Geri Bildirim', analytics:'Analitik',
  tasks:'Görev ve Yetki', quality:'Veri Kalitesi',
  appActivity:'Uygulama Akışı',
  inbox:'Belge İnceleme',
};
export type Page = keyof typeof pageNames;
export type Role = 'admin' | 'cafe' | 'community';
export const roleLabels: Record<Role,string> = {
  admin:'Yönetici',
  cafe:'Kafe sahibi · İşletme 0001', community:'Topluluk sahibi · Topluluk 0001',
};
export const rolePages: Record<Role,Page[]> = {
  admin:['overview','appActivity','ads','directory','inbox','customers','marketing','service','analytics','tasks','quality'],
  cafe:['overview','ads','marketing','analytics'],
  community:['overview','events','followers','calendar','announcements','marketing','analytics'],
};
export interface Account { username:string; role:Role; partnerId?:string }
export const ticketCategories = ['İçerik bildirimi','Hesap erişimi','Etkinlik bilgisi','Güvenlik bildirimi','Kampanya düzeltme'];
export const assignees = ['SupportModerator 01','SupportModerator 02','PlatformAdmin'];
export const taskRoles = ['PlatformAdmin','CommunityPartnershipManager','SupportModerator'];
export const rfmSegmentNames = ['Şampiyonlar','Sadık partnerler','Potansiyel sadıklar','Yeni partnerler','Umut vadedenler','İlgi bekleyenler','Uyumak üzere','Risk altında','Kaybetmemeliyiz','Uykuda'] as const;

export function eventPromotionAudiences(role: Role): readonly string[] {
  const interested = 'Etkinlikle ilgilenebilecek öğrenciler';
  return role === 'community' ? ['Topluluk takipçileri', interested] : [interested, 'Tüm uygun öğrenciler'];
}
