import type { BrandKit, SafeFontFamily, WorkspaceState } from '../types/deck';

export const SAFE_FONTS: { value: SafeFontFamily; label: string; note: string }[] = [
  { value: 'Calibri', label: 'Calibri', note: 'Mặc định Office, hỗ trợ tiếng Việt rất tốt' },
  { value: 'Arial', label: 'Arial', note: 'An toàn tối đa trên Windows & macOS' },
  { value: 'Segoe UI', label: 'Segoe UI', note: 'Hiện đại, rõ nét trên Windows' },
  { value: 'Roboto', label: 'Roboto', note: 'Hiện đại (cần cài font nếu mở offline)' },
  { value: 'Be Vietnam Pro', label: 'Be Vietnam Pro', note: 'Tối ưu tiếng Việt (cần cài font trên máy)' },
];

export const DEFAULT_BRAND_KITS: BrandKit[] = [
  {
    id: 'bk_navy',
    name: 'Corporate Navy',
    colors: {
      primary: '#0F2942',
      secondary: '#1E5A8A',
      accent: '#0EA5A4',
      background: '#FFFFFF',
      surface: '#F4F7FA',
      border: '#CBD5E1',
      text: '#1E293B',
      mutedText: '#64748B',
    },
    fonts: {
      heading: 'Calibri',
      body: 'Calibri',
    },
    logoDataUrl: null,
    footer: {
      companyName: 'Báo cáo Quản trị Doanh nghiệp',
      confidentialLabel: 'Nội bộ',
      showPageNumber: true,
    },
  },
  {
    id: 'bk_emerald',
    name: 'Executive Emerald',
    colors: {
      primary: '#064E3B',
      secondary: '#047857',
      accent: '#D97706',
      background: '#FFFFFF',
      surface: '#F0FDF4',
      border: '#BBF7D0',
      text: '#1F2937',
      mutedText: '#6B7280',
    },
    fonts: {
      heading: 'Arial',
      body: 'Arial',
    },
    logoDataUrl: null,
    footer: {
      companyName: 'Ban Chiến lược & Chuyển đổi số',
      confidentialLabel: 'Bảo mật',
      showPageNumber: true,
    },
  },
];

export function createDefaultWorkspace(): WorkspaceState {
  return {
    schemaVersion: 1,
    activeDeckId: 'deck_sample_q4',
    brandKits: structuredClone(DEFAULT_BRAND_KITS),
    decks: [
      {
        id: 'deck_sample_q4',
        title: 'Báo cáo Kết quả Kinh doanh Quý 4',
        brandKitId: 'bk_navy',
        updatedAt: new Date().toISOString(),
        slides: [
          {
            id: 'slide_1',
            kicker: 'TỔNG QUAN TÀI CHÍNH',
            actionTitle: 'Doanh thu Q4 tăng 18,4% nhờ mở rộng kênh doanh nghiệp và tối ưu chi phí vận hành',
            subtitle: 'Ba trụ cột chính thúc đẩy hiệu quả kinh doanh vượt kế hoạch năm',
            layoutId: 'three-columns',
            source: 'Phòng Tài chính & Kế toán nội bộ, Q4/2026',
            modules: [
              {
                id: 'mod_1_1',
                title: 'Chỉ số trọng tâm',
                style: 'tinted',
                components: [
                  {
                    id: 'cmp_1_1',
                    type: 'kpi',
                    value: '142,8',
                    unit: 'tỷ VND',
                    label: 'Doanh thu thuần Q4/2026',
                    trend: 'up',
                    trendText: '+18,4% so với cùng kỳ',
                  },
                  {
                    id: 'cmp_1_2',
                    type: 'kpi',
                    value: '24,6',
                    unit: '%',
                    label: 'Biên lợi nhuận hoạt động',
                    trend: 'up',
                    trendText: '+2,1 điểm phần trăm',
                  },
                ],
              },
              {
                id: 'mod_1_2',
                title: 'Tăng trưởng theo quý',
                style: 'card',
                components: [
                  {
                    id: 'cmp_1_3',
                    type: 'chart',
                    chartType: 'bar',
                    title: 'Doanh thu (tỷ VND)',
                    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
                    series: [
                      { name: '2025', values: [98, 106, 112, 120.6] },
                      { name: '2026', values: [110, 121, 130, 142.8] },
                    ],
                    showLegend: true,
                    showValues: true,
                  },
                ],
              },
              {
                id: 'mod_1_3',
                title: 'Điểm nhấn điều hành',
                style: 'card',
                components: [
                  {
                    id: 'cmp_1_4',
                    type: 'icon-label',
                    iconName: 'trending-up',
                    title: 'Kênh B2B bứt phá',
                    description: 'Đóng góp 62% tổng doanh thu mới với hợp đồng dài hạn.',
                  },
                  {
                    id: 'cmp_1_5',
                    type: 'icon-label',
                    iconName: 'shield-check',
                    title: 'Kiểm soát chi phí chặt chẽ',
                    description: 'Tỷ lệ chi phí vận hành giảm 3,2% nhờ tự động hóa quy trình.',
                  },
                  {
                    id: 'cmp_1_6',
                    type: 'text',
                    mode: 'bullets',
                    content: '',
                    bullets: [
                      'Tỷ lệ giữ chân khách hàng đạt 93%',
                      'Công nợ quá hạn giảm xuống dưới 1,8%',
                    ],
                  },
                ],
              },
            ],
          },
          {
            id: 'slide_2',
            kicker: 'PHÂN TÍCH ĐÓNG GÓP',
            actionTitle: 'Miền Nam và nhóm sản phẩm giải pháp số dẫn dắt biên lợi nhuận toàn công ty',
            subtitle: 'So sánh cơ cấu doanh thu và kế hoạch phân bổ nguồn lực Q1/2027',
            layoutId: 'hero-left-3',
            source: 'Hệ thống ERP & CRM nội bộ, 12/2026',
            modules: [
              {
                id: 'mod_2_1',
                title: 'So sánh theo khu vực & dòng sản phẩm',
                style: 'card',
                components: [
                  {
                    id: 'cmp_2_1',
                    type: 'table',
                    headers: ['Khu vực', 'Doanh thu (tỷ)', 'Tăng trưởng', 'Biên LN'],
                    rows: [
                      ['Miền Nam', '68,4', '+22,1%', '27,5%'],
                      ['Miền Bắc', '49,2', '+15,4%', '23,8%'],
                      ['Miền Trung', '25,2', '+14,8%', '20,1%'],
                    ],
                  },
                  {
                    id: 'cmp_2_2',
                    type: 'chart',
                    chartType: 'line',
                    title: 'Biên lợi nhuận (%)',
                    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
                    series: [
                      { name: 'Biên LN ròng', values: [19.2, 21.0, 22.8, 24.6] },
                    ],
                    showLegend: false,
                    showValues: true,
                  },
                ],
              },
              {
                id: 'mod_2_2',
                title: 'Miền Nam tăng nhanh nhất',
                style: 'tinted',
                components: [
                  {
                    id: 'cmp_2_3',
                    type: 'text',
                    mode: 'paragraph',
                    content: 'Chiếm 48% doanh thu nhờ thêm 14 đối tác chiến lược trong Q4.',
                    bullets: [],
                  },
                ],
              },
              {
                id: 'mod_2_3',
                title: 'Dịch vụ số dẫn đầu biên',
                style: 'card',
                components: [
                  {
                    id: 'cmp_2_4',
                    type: 'kpi',
                    value: '34,2',
                    unit: '%',
                    label: 'Biên LN giải pháp số',
                    trend: 'up',
                    trendText: '+9,6 điểm so với TB',
                  },
                ],
              },
              {
                id: 'mod_2_4',
                title: 'Ưu tiên đầu tư 2027',
                style: 'card',
                components: [
                  {
                    id: 'cmp_2_5',
                    type: 'icon-label',
                    iconName: 'target',
                    title: 'Mở rộng Miền Bắc',
                    description: 'Mục tiêu đạt 58 tỷ trong Q2/2027.',
                  },
                ],
              },
            ],
          },
          {
            id: 'slide_3',
            kicker: 'LỘ TRÌNH TRIỂN KHAI',
            actionTitle: 'Bốn giai đoạn hành động Q1–Q4/2027 đảm bảo hoàn thành mục tiêu 650 tỷ doanh thu',
            subtitle: 'Phân kỳ rõ mốc bàn giao, nguồn lực và KPI theo dõi từng quý',
            layoutId: 'four-columns',
            source: 'Ban Kế hoạch & Điều hành Chiến lược',
            modules: [
              {
                id: 'mod_3_1',
                title: 'Q1: Chuẩn hóa nền tảng',
                style: 'card',
                components: [
                  {
                    id: 'cmp_3_1',
                    type: 'icon-label',
                    iconName: 'layers',
                    title: 'Tái cấu trúc quy trình',
                    description: 'Đồng bộ báo cáo quản trị theo chuẩn KPI mới.',
                  },
                  {
                    id: 'cmp_3_2',
                    type: 'text',
                    mode: 'bullets',
                    content: '',
                    bullets: ['Chốt ngân sách 2027', 'Tuyển 12 chuyên viên B2B'],
                  },
                ],
              },
              {
                id: 'mod_3_2',
                title: 'Q2: Mở rộng thị trường',
                style: 'card',
                components: [
                  {
                    id: 'cmp_3_3',
                    type: 'icon-label',
                    iconName: 'globe',
                    title: 'Tăng độ phủ miền Bắc & Trung',
                    description: 'Ký mới tối thiểu 20 khách hàng doanh nghiệp vừa.',
                  },
                  {
                    id: 'cmp_3_4',
                    type: 'kpi',
                    value: '155',
                    unit: 'tỷ',
                    label: 'Mục tiêu Q2',
                    trend: 'neutral',
                  },
                ],
              },
              {
                id: 'mod_3_3',
                title: 'Q3: Tăng tốc số hóa',
                style: 'card',
                components: [
                  {
                    id: 'cmp_3_5',
                    type: 'icon-label',
                    iconName: 'cpu',
                    title: 'Ra mắt gói giải pháp 2.0',
                    description: 'Tích hợp phân tích tự động giúp tăng giá trị hợp đồng.',
                  },
                  {
                    id: 'cmp_3_6',
                    type: 'text',
                    mode: 'bullets',
                    content: '',
                    bullets: ['Chuyển đổi 40% KH hiện hữu'],
                  },
                ],
              },
              {
                id: 'mod_3_4',
                title: 'Q4: Tối ưu & Tổng kết',
                style: 'tinted',
                components: [
                  {
                    id: 'cmp_3_7',
                    type: 'icon-label',
                    iconName: 'award',
                    title: 'Chốt mục tiêu cả năm',
                    description: 'Duy trì biên lợi nhuận > 25% và chuẩn bị kế hoạch 2028.',
                  },
                  {
                    id: 'cmp_3_8',
                    type: 'kpi',
                    value: '650',
                    unit: 'tỷ',
                    label: 'Tổng mục tiêu 2027',
                    trend: 'up',
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };
}
