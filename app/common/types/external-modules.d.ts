declare module '*.css' {
  const content: string;
  export default content;
}

declare module 'swiper/css' {
  const content: string;
  export default content;
}
declare module 'swiper/css/free-mode' {
  const content: string;
  export default content;
}
declare module 'swiper/css/navigation' {
  const content: string;
  export default content;
}
declare module 'swiper/css/scrollbar' {
  const content: string;
  export default content;
}
declare module 'swiper/css/mousewheel' {
  const content: string;
  export default content;
}
declare module 'swiper/css/pagination' {
  const content: string;
  export default content;
}
declare module 'swiper/css/thumbs' {
  const content: string;
  export default content;
}
declare module 'swiper/css/zoom' {
  const content: string;
  export default content;
}
declare module 'swiper/css/virtual' {
  const content: string;
  export default content;
}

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
