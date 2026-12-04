/**
 * HWeather 公开 API 的接口规格。
 *
 * 这份数据同时喂给文档页里的 <ApiPlayground />（客户端组件），
 * 所以只能放纯数据，不能 import 任何服务端模块。
 *
 * 示例响应除历史天气外均为 2026-12-04 的真实抓取。
 */

export type ApiAuth = 'public' | 'login' | 'token';

export interface ApiParam {
  name: string;
  required?: boolean;
  type?: 'text' | 'number' | 'select';
  /** 表单里的默认值 */
  defaultValue?: string;
  placeholder?: string;
  /** 一句话说明，纯文本 */
  desc?: string;
  step?: string;
  options?: { value: string; label: string }[];
}

export interface ApiEndpoint {
  id: string;
  name: string;
  method: 'GET' | 'POST' | 'DELETE';
  path: string;
  auth: ApiAuth;
  params?: ApiParam[];
  /** POST 请求体模板 */
  body?: string;
  sample: unknown;
  sampleNote?: string;
}

export const DEFAULT_BASE_URL = 'https://weather.hn3.top';

const HANGZHOU = '101210101';

export const endpoints: ApiEndpoint[] = [
  {
    id: 'api-index',
    name: '服务自描述',
    method: 'GET',
    path: '/api/v1',
    auth: 'public',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        service: 'HWeather Public API',
        version: '1',
        basePath: '/api/v1',
        status: 'stable',
        serverTime: '2026-12-04 23:24:55',
        auth: { apiKeyHeader: 'X-API-Key', bearerSupported: true, anonymousAllowed: true },
        rateLimit: {
          windowSeconds: 60,
          anonymousPerWindow: 300,
          userPerWindow: 300,
          apiKeyPerWindow: 120,
          maxConcurrent: 8,
        },
        moduleCount: 9,
        modules: [
          {
            id: 'weather.now',
            name: '实时天气',
            method: 'GET',
            path: '/api/v1/weather/now',
            status: 'AVAILABLE',
          },
        ],
      },
    },
  },
  {
    id: 'health',
    name: '存活探针',
    method: 'GET',
    path: '/api/v1/health',
    auth: 'public',
    sample: {
      code: 200,
      msg: 'success',
      data: { status: 'UP', version: '1', serverTime: '2026-12-04 23:27:05' },
    },
  },
  {
    id: 'weather-cities',
    name: '城市搜索',
    method: 'GET',
    path: '/api/v1/weather/cities',
    auth: 'public',
    params: [
      {
        name: 'keyword',
        required: true,
        defaultValue: 'hangzhou',
        placeholder: '杭州 / hangzhou / beijing',
        desc: '城市名称或拼音，≤ 50 字符',
      },
    ],
    sampleNote: '真实响应，已裁剪为 2 条',
    sample: {
      code: 200,
      msg: 'success',
      data: [
        {
          name: '杭州',
          id: '101210101',
          lat: '30.24603',
          lon: '120.21079',
          adm2: '杭州',
          adm1: '浙江省',
          country: '中国',
          tz: 'Asia/Shanghai',
          type: 'city',
          namePin: 'hangzhou',
        },
        {
          name: '萧山',
          id: '101210102',
          lat: '30.16293',
          lon: '120.27069',
          adm2: '杭州',
          adm1: '浙江省',
          country: '中国',
          tz: 'Asia/Shanghai',
          type: 'city',
          namePin: 'xiaoshan',
        },
      ],
    },
  },
  {
    id: 'weather-now',
    name: '实时天气',
    method: 'GET',
    path: '/api/v1/weather/now',
    auth: 'public',
    params: [
      { name: 'id', required: true, defaultValue: HANGZHOU, desc: '城市 ID，由 /weather/cities 获取' },
    ],
    sample: {
      code: 200,
      msg: 'success',
      data: {
        code: '200',
        updateTime: '2026-12-04T23:21+08:00',
        fxLink: 'https://www.qweather.com/weather/hangzhou-101210101.html',
        now: {
          obsTime: '2026-12-04T23:05+08:00',
          temp: '17',
          icon: '501',
          text: '雾',
          wind360: '225',
          windDir: '西南风',
          windScale: '2',
          windSpeed: '9',
          humidity: '88',
          precip: '0.0',
          pressure: '1010',
          cloud: '9',
          dew: '18',
          feelsLike: '16',
          vis: '5',
        },
        refer: { sources: ['QWeather'], license: ['QWeather Developers License'] },
      },
    },
  },
  {
    id: 'weather-hourly',
    name: '逐小时预报',
    method: 'GET',
    path: '/api/v1/weather/hourly',
    auth: 'public',
    params: [
      { name: 'id', required: true, defaultValue: HANGZHOU, desc: '城市 ID' },
      {
        name: 'hours',
        type: 'select',
        defaultValue: '24',
        desc: '预报时长（当前只支持 24 / 72 两档）',
        options: [
          { value: '24', label: '24 小时' },
          { value: '72', label: '72 小时' },
        ],
      },
    ],
    sampleNote: '真实响应，已裁剪为 2 条',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        code: '200',
        updateTime: '2026-12-04T23:21+08:00',
        hourly: [
          {
            fxTime: '2026-12-05T00:00+08:00',
            temp: '19',
            icon: '150',
            text: '晴',
            wind360: '159',
            windDir: '南风',
            windScale: '1-3',
            windSpeed: '0',
            humidity: '87',
            precip: '0.0',
            pressure: '1010',
            cloud: '21',
            dew: '15',
            pop: '1',
          },
          {
            fxTime: '2026-12-05T01:00+08:00',
            temp: '19',
            icon: '150',
            text: '晴',
            wind360: '163',
            windDir: '南风',
            windScale: '1-3',
            windSpeed: '0',
            humidity: '84',
            precip: '0.0',
            pressure: '1010',
            cloud: '32',
            dew: '15',
            pop: '7',
          },
        ],
      },
    },
  },
  {
    id: 'weather-daily',
    name: '逐日预报',
    method: 'GET',
    path: '/api/v1/weather/daily',
    auth: 'public',
    params: [
      { name: 'id', required: true, defaultValue: HANGZHOU, desc: '城市 ID' },
      {
        name: 'days',
        type: 'select',
        defaultValue: '3',
        desc: '预报天数（当前只支持 3 / 7 / 10 / 15 四档）',
        options: [
          { value: '3', label: '3 天' },
          { value: '7', label: '7 天' },
          { value: '10', label: '10 天' },
          { value: '15', label: '15 天' },
        ],
      },
    ],
    sampleNote: '真实响应，已裁剪为 2 条',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        code: '200',
        updateTime: '2026-12-04T23:21+08:00',
        daily: [
          {
            fxDate: '2026-12-04',
            sunrise: '06:39',
            sunset: '16:58',
            moonrise: '02:06',
            moonset: '13:40',
            moonPhase: '残月',
            moonPhaseIcon: '807',
            tempMax: '25',
            tempMin: '17',
            iconDay: '101',
            textDay: '多云',
            iconNight: '151',
            textNight: '多云',
            windDirDay: '东北风',
            windScaleDay: '1-3',
            windSpeedDay: '3',
            windDirNight: '西南风',
            windScaleNight: '1-3',
            humidity: '84',
            precip: '0.0',
            pressure: '1008',
            uvIndex: '2',
            vis: '24',
            cloud: '9',
          },
          {
            fxDate: '2026-12-05',
            sunrise: '06:40',
            sunset: '16:58',
            moonrise: '03:04',
            moonset: '14:11',
            moonPhase: '残月',
            moonPhaseIcon: '807',
            tempMax: '28',
            tempMin: '19',
            iconDay: '100',
            textDay: '晴',
            iconNight: '151',
            textNight: '多云',
            windDirDay: '西南风',
            windScaleDay: '1-3',
            windSpeedDay: '3',
            windDirNight: '西南风',
            windScaleNight: '1-3',
            humidity: '87',
            precip: '0.0',
            pressure: '1005',
            uvIndex: '3',
            vis: '23',
            cloud: '4',
          },
        ],
      },
    },
  },
  {
    id: 'weather-minutely',
    name: '分钟级降水',
    method: 'GET',
    path: '/api/v1/weather/minutely',
    auth: 'public',
    params: [
      { name: 'lat', type: 'number', required: true, defaultValue: '30.29', step: '0.0001', desc: '纬度，-90 ~ 90' },
      { name: 'lon', type: 'number', required: true, defaultValue: '120.15', step: '0.0001', desc: '经度，-180 ~ 180' },
    ],
    sampleNote: '真实响应，已裁剪为 2 条',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        code: '200',
        updateTime: '2026-12-04T23:15+08:00',
        summary: '未来两小时无降水',
        minutely: [
          { fxTime: '2026-12-04T23:15+08:00', precip: '0.00', type: 'rain' },
          { fxTime: '2026-12-04T23:20+08:00', precip: '0.00', type: 'rain' },
        ],
      },
    },
  },
  {
    id: 'weather-air-quality',
    name: '空气质量',
    method: 'GET',
    path: '/api/v1/weather/air-quality',
    auth: 'public',
    params: [
      { name: 'lat', type: 'number', required: true, defaultValue: '30.29', step: '0.0001', desc: '纬度' },
      { name: 'lon', type: 'number', required: true, defaultValue: '120.15', step: '0.0001', desc: '经度' },
    ],
    sampleNote: '真实响应，已裁剪为 2 项污染物',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        metadata: {
          tag: '7c0b6909759b5b2ee95c6a6850bf1332',
          attributions: ['https://developer.qweather.com/attribution.html'],
        },
        indexes: [
          {
            code: 'cn-mee',
            name: 'AQI (CN)',
            aqi: 93,
            aqiDisplay: '93',
            level: '2',
            category: '良',
            color: { red: 255, green: 255, blue: 0, alpha: 1 },
            primaryPollutant: { code: 'pm2p5', name: 'PM 2.5', fullName: '细颗粒物（PM2.5）' },
            health: {
              effect: '空气质量可接受，但某些污染物可能对极少数异常敏感人群健康有较弱影响。',
              advice: {
                generalPopulation: '一般人群可正常活动。',
                sensitivePopulation: '极少数异常敏感人群应减少户外活动。',
              },
            },
          },
        ],
        pollutants: [
          {
            code: 'pm2p5',
            name: 'PM 2.5',
            fullName: '细颗粒物（PM2.5）',
            concentration: { value: 56, unit: 'μg/m³' },
            subIndexes: [{ code: 'cn-mee', aqi: 93, aqiDisplay: '93' }],
          },
          {
            code: 'pm10',
            name: 'PM 10',
            fullName: '可吸入颗粒物（PM10）',
            concentration: { value: 74, unit: 'μg/m³' },
            subIndexes: [{ code: 'cn-mee', aqi: 68, aqiDisplay: '68' }],
          },
        ],
      },
    },
  },
  {
    id: 'weather-warnings',
    name: '灾害预警',
    method: 'GET',
    path: '/api/v1/weather/warnings',
    auth: 'public',
    params: [
      { name: 'lat', type: 'number', required: true, defaultValue: '30.29', step: '0.0001', desc: '纬度' },
      { name: 'lon', type: 'number', required: true, defaultValue: '120.15', step: '0.0001', desc: '经度' },
    ],
    sample: {
      code: 200,
      msg: 'success',
      data: {
        code: '200',
        updateTime: '2026-12-04T23:24+08:00',
        warning: [],
        refer: {
          sources: ['国家预警信息发布中心 (12379)'],
          license: ['QWeather Developers License'],
        },
      },
    },
  },
  {
    id: 'weather-life-indices',
    name: '生活指数',
    method: 'GET',
    path: '/api/v1/weather/life-indices',
    auth: 'public',
    params: [
      { name: 'id', required: true, defaultValue: HANGZHOU, desc: '城市 ID' },
      {
        name: 'days',
        type: 'select',
        defaultValue: '1',
        desc: '查询天数（当前只支持 1 / 3 两档）',
        options: [
          { value: '1', label: '今天' },
          { value: '3', label: '今起 3 天' },
        ],
      },
    ],
    sampleNote: '真实响应，已裁剪为 3 条',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        code: '200',
        updateTime: '2026-12-04T23:25+08:00',
        daily: [
          {
            date: '2026-12-04',
            type: '1',
            name: '运动指数',
            level: '2',
            category: '较适宜',
            text: '天气较好，户外运动请注意防晒。',
          },
          {
            date: '2026-12-04',
            type: '2',
            name: '洗车指数',
            level: '4',
            category: '不宜',
            text: '不宜洗车，未来24小时内有雾，如果在此期间洗车，会弄脏您的爱车。',
          },
          {
            date: '2026-12-04',
            type: '3',
            name: '穿衣指数',
            level: '6',
            category: '热',
            text: '天气热，建议着短裙、短裤、短薄外套、T恤等夏季服装。',
          },
        ],
      },
    },
  },
  {
    id: 'weather-history',
    name: '历史天气',
    method: 'GET',
    path: '/api/v1/weather/history',
    auth: 'login',
    params: [
      { name: 'location', required: true, defaultValue: HANGZHOU, desc: '城市 ID，或 经度,纬度' },
      { name: 'start', defaultValue: '2026-11-25', placeholder: 'yyyy-MM-dd', desc: '开始日期，缺省为最近 7 天' },
      { name: 'end', defaultValue: '2026-11-29', placeholder: 'yyyy-MM-dd', desc: '结束日期，自动收敛到「今天 − 5 天」' },
    ],
    sampleNote: '文档示例：查询更早区间需登录令牌或 API Key',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        location: 'id_101210101',
        name: '杭州',
        latitude: 30.28746,
        longitude: 120.15358,
        source: 'open-meteo',
        kind: 'reanalysis',
        attribution: 'Weather data by Open-Meteo.com (CC BY 4.0)',
        start: '2024-01-01',
        end: '2024-01-02',
        partial: false,
        days: [
          {
            date: '2024-01-01',
            tempMax: 9.1,
            tempMin: -1.2,
            tempAvg: 3.7,
            precip: 0,
            precipHours: 0,
            windMax: 7.9,
            windDir: 62,
            sunshineHours: 9.94,
            weatherCode: 1,
            text: '晴间多云',
            icon: 'mainly-clear',
          },
          {
            date: '2024-01-02',
            tempMax: 11.8,
            tempMin: -1.4,
            tempAvg: 5.2,
            precip: 1.2,
            precipHours: 4,
            windMax: 16.9,
            windDir: 350,
            sunshineHours: 8.15,
            weatherCode: 53,
            text: '毛毛雨',
            icon: 'drizzle',
          },
        ],
        missingDates: [],
      },
    },
  },
  {
    id: 'api-keys-list',
    name: '查看我的密钥',
    method: 'GET',
    path: '/api/v1/user/api-keys',
    auth: 'token',
    sample: {
      code: 200,
      msg: 'success',
      data: [
        {
          id: 12,
          name: '个人博客',
          maskedKey: 'hw_live_••••••••HgJt',
          status: 0,
          expired: false,
          usable: true,
          expiresAt: '2027-01-01 00:00:00',
          lastUsedAt: '2026-12-01 22:10:31',
          requestCount: 128,
          createTime: '2026-11-28 09:12:03',
        },
      ],
    },
  },
  {
    id: 'api-keys-create',
    name: '创建密钥',
    method: 'POST',
    path: '/api/v1/user/api-keys',
    auth: 'token',
    body: '{\n  "name": "个人博客",\n  "expiresAt": "2027-01-01 00:00:00"\n}',
    sample: {
      code: 200,
      msg: 'success',
      data: {
        id: 12,
        name: '个人博客',
        key: 'hw_live_7Fq2mR9xTb4LkP0sVn8cZaYdWu3eHgJt',
        maskedKey: 'hw_live_••••••••HgJt',
        warning: '请立即复制保存，密钥只显示这一次；服务端不保存明文，遗失只能重新生成',
      },
    },
  },
  {
    id: 'avatars',
    name: '历史头像',
    method: 'GET',
    path: '/api/v1/user/avatars',
    auth: 'login',
    sample: {
      code: 200,
      msg: 'success',
      data: [
        {
          id: 8,
          url: 'https://minio.api.hn3.top/weather/12/a1b2.png',
          source: 'upload',
          current: true,
          createTime: '2026-11-30 20:11:02',
        },
        {
          id: 5,
          url: 'https://minio.api.hn3.top/weather/12/9f3e.png',
          source: 'upload',
          current: false,
          createTime: '2026-11-20 12:03:44',
        },
      ],
    },
  },
];

export function getEndpoint(id: string): ApiEndpoint | undefined {
  return endpoints.find((endpoint) => endpoint.id === id);
}
