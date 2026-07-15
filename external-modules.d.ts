declare module '*.css';
declare module 'swiper/css';
declare module 'swiper/css/free-mode';
declare module 'swiper/css/navigation';
declare module 'swiper/css/scrollbar';
declare module 'swiper/css/mousewheel';
declare module 'swiper/css/pagination';
declare module 'swiper/css/thumbs';
declare module 'swiper/css/zoom';
declare module 'swiper/css/virtual';

declare module 'vee-validate' {
  export const useField: (...args: any[]) => any;
  export const useForm: (...args: any[]) => any;
}

declare module 'jsonwebtoken' {
  const jwt: any;
  export default jwt;
}

declare global {
  interface VKIDPayload {
    code: string;
    device_id: string;
  }

  interface VKIDLike {
    Config: {
      init: (config: Record<string, any>) => void;
    };
    ConfigResponseMode: Record<string, any>;
    ConfigSource: Record<string, any>;
    WidgetEvents: Record<string, any>;
    OneTapInternalEvents: Record<string, any>;
    OneTap: new () => {
      render: (options: Record<string, any>) => {
        on: (event: any, handler: (payload: VKIDPayload) => void) => any;
      };
    };
    Auth: {
      exchangeCode: (code: string, deviceId: string) => Promise<any>;
    };
  }

  interface Window {
    VKIDSDK?: VKIDLike;
  }
}

export {};
