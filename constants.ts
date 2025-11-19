
import { LevelConfig, MoodType, Language } from './types';

// High Def resolution (4:3 aspect ratio for webcam match)
export const CANVAS_WIDTH = 1024;
export const CANVAS_HEIGHT = 768;

export const GRAVITY = 0.35; // Slightly lower gravity for better float
export const MAX_ITEMS = 8; 
export const MOTION_THRESHOLD = 25; 
export const MOTION_TRIGGER_COUNT = 12; 

export const TRANSLATIONS = {
    zh: {
        title: "情绪切切乐",
        subtitle: "今天心情怎么样？",
        selectMode: "选择一个模式来释放你的情绪",
        playNow: "开始",
        tryAi: "试试 AI",
        configTitle: "游戏配置",
        mouse: "鼠标模式",
        camera: "体感模式",
        startGame: "开始游戏",
        addItemsFirst: "请先添加物品",
        activeItems: "当前物品",
        clear: "清空",
        suggestions: "推荐预设",
        add: "添加",
        inputPlaceholder: "添加自定义物品...",
        aiGenTitle: "AI 智能生成",
        textMode: "文字描述",
        imageMode: "图片识别",
        aiPlaceholder: "描述一下让你心烦意乱的事...",
        uploadImage: "上传图片",
        generate: "生成关卡",
        aiLimitTitle: "AI 次数",
        aiLimitRemaining: "今日剩余体验次数",
        aiLimitReached: "今日次数用完，请明天再试",
        sessionReport: "本局报告",
        score: "分数",
        rage: "怒气值",
        energy: "热量",
        mood: "心情指数",
        menu: "主菜单",
        playAgain: "再玩一次",
        initializing: "初始化体感引擎...",
        cameraErrorTitle: "无法访问摄像头",
        cameraErrorDesc: "请允许浏览器访问摄像头以开始游戏",
        deviceError: "未检测到摄像头设备",
        genericError: "摄像头启动失败，请刷新重试",
        refresh: "刷新页面",
        modes: {
            ANGRY: { label: "暴躁模式", desc: "世界太吵了，给我安静点！" },
            SAD: { label: "EMO模式", desc: "累了...感觉不会再爱了..." },
            HAPPY: { label: "摸鱼模式", desc: "工作是老板的，快乐是自己的~" },
            AI: { label: "AI 智能生成", desc: "说出你的故事，定制专属关卡" }
        }
    },
    en: {
        title: "Mood Slicer",
        subtitle: "How Are You Today?",
        selectMode: "Select a mode to match your mood",
        playNow: "Play",
        tryAi: "Try AI",
        configTitle: "Configuration",
        mouse: "Mouse",
        camera: "Camera",
        startGame: "START GAME",
        addItemsFirst: "ADD ITEMS FIRST",
        activeItems: "Active Items",
        clear: "Clear",
        suggestions: "Suggestions",
        add: "ADD",
        inputPlaceholder: "Add custom item...",
        aiGenTitle: "AI Generation",
        textMode: "Text",
        imageMode: "Image",
        aiPlaceholder: "Describe what's bothering you...",
        uploadImage: "Upload Image",
        generate: "Generate Level",
        aiLimitTitle: "AI Uses",
        aiLimitRemaining: "Daily uses left",
        aiLimitReached: "You've used all AI runs for today",
        sessionReport: "Session Report",
        score: "Score",
        rage: "Rage",
        energy: "Energy",
        mood: "Mood Boost",
        menu: "Menu",
        playAgain: "Play Again",
        initializing: "Initializing Motion Engine...",
        cameraErrorTitle: "Camera Access Denied",
        cameraErrorDesc: "Please allow camera access to play.",
        deviceError: "No camera device found.",
        genericError: "Camera failed to start.",
        refresh: "Refresh Page",
        modes: {
            ANGRY: { label: "RAGE MODE", desc: "The world is too loud. Silence it!" },
            SAD: { label: "GLOOM MODE", desc: "Tired... just want to be alone..." },
            HAPPY: { label: "CHILL MODE", desc: "Work hard, play harder!" },
            AI: { label: "AI Generation", desc: "Tell your story, I'll build the level." }
        }
    }
};

export const IMPACT_WORDS = {
    zh: {
        ANGRY: ["滚!", "驳回!", "闭嘴!", "走开!", "再见!", "K.O.", "爽!"],
        SAD: ["呜呜", "走好", "拜拜", "叹气", "唉..."],
        HAPPY: ["拿来!", "我的!", "好耶!", "真香!", "加薪!", "Nice!"]
    },
    en: {
        ANGRY: ["NOPE!", "BYE!", "SHUT UP", "GO AWAY", "BOOM", "K.O.", "GONE"],
        SAD: ["Sigh...", "Bye...", "Tears", "Gone", "Oh no"],
        HAPPY: ["MINE!", "YAY!", "WOOHOO", "YUMMY", "NICE!", "COOL"]
    }
};

// Mood Configurations - Chinese
const MOOD_CONFIG_ZH: Record<Exclude<MoodType, 'AI_GENERATED'>, LevelConfig> = {
    ANGRY: {
        label: "暴躁模式",
        description: "世界太吵了，给我安静点！",
        buttonText: "毁灭吧！",
        themeColor: "from-red-500 to-orange-600",
        gradient: "bg-gradient-to-br from-red-900 via-red-800 to-orange-900",
        bgStyle: "contrast(1.2) saturate(1.2)", 
        interactionType: 'SLICE',
        visualTheme: 'DESTRUCTION',
        musicBpm: 170,
        musicTheme: 'HEAVY_METAL',
        items: [
            { name: '傻X领导', emoji: '👹', color: '#EF4444', points: 50, isBomb: false },
            { name: '改需求', emoji: '🤬', color: '#F97316', points: 40, isBomb: false },
            { name: '电脑死机', emoji: '💻', color: '#64748B', points: 30, isBomb: false },
            { name: '杠精', emoji: '😤', color: '#EA580C', points: 35, isBomb: false },
            { name: '画大饼', emoji: '🥞', color: '#EAB308', points: 25, isBomb: false },
            { name: '甩锅', emoji: '🍳', color: '#94A3B8', points: 20, isBomb: false },
            { name: '无脑会议', emoji: '📢', color: '#475569', points: 30, isBomb: false },
            { name: 'PPT', emoji: '📉', color: '#7C3AED', points: 20, isBomb: false },
            { name: '背黑锅', emoji: '🎒', color: '#1E293B', points: 60, isBomb: false },
            { name: '裁员信', emoji: '💣', color: '#000000', points: -100, isBomb: true },
        ]
    },
    SAD: {
        label: "EMO模式",
        description: "累了...感觉不会再爱了...",
        buttonText: "心碎了...",
        themeColor: "from-slate-400 to-blue-500",
        gradient: "bg-gradient-to-b from-slate-800 via-blue-900 to-black",
        bgStyle: "grayscale(0.6) contrast(1.1)", 
        interactionType: 'SLICE',
        visualTheme: 'SAD_RAIN',
        musicBpm: 85,
        musicTheme: 'LO_FI',
        items: [
            { name: '无偿加班', emoji: '🌚', color: '#475569', points: 20, isBomb: false },
            { name: '通勤2小时', emoji: '🚌', color: '#64748B', points: 15, isBomb: false },
            { name: '没钱', emoji: '💸', color: '#94A3B8', points: 25, isBomb: false },
            { name: '失眠', emoji: '💤', color: '#6366F1', points: 10, isBomb: false },
            { name: '内卷', emoji: '🌀', color: '#3B82F6', points: 30, isBomb: false },
            { name: '周一', emoji: '📅', color: '#1E293B', points: 40, isBomb: false },
            { name: '调休', emoji: '😫', color: '#64748B', points: 20, isBomb: false },
            { name: '孤独', emoji: '🍂', color: '#B45309', points: 20, isBomb: false },
            { name: '被放鸽子', emoji: '🕊️', color: '#F1F5F9', points: 15, isBomb: false },
            { name: 'HR谈话', emoji: '💣', color: '#000000', points: -50, isBomb: true },
        ]
    },
    HAPPY: {
        label: "摸鱼模式",
        description: "工作是老板的，快乐是自己的~",
        buttonText: "开溜！",
        themeColor: "from-teal-400 to-cyan-500",
        gradient: "bg-gradient-to-br from-teal-800 via-cyan-700 to-blue-900",
        bgStyle: "brightness(1.1) saturate(1.1)", 
        interactionType: 'COLLECT', // Catching fish
        visualTheme: 'UNDERWATER',
        musicBpm: 110,
        musicTheme: 'ARCADE',
        items: [
            { name: '下午茶', emoji: '🧋', color: '#F97316', points: 10, isBomb: false },
            { name: '小鱼干', emoji: '🐟', color: '#0EA5E9', points: 50, isBomb: false },
            { name: '八卦', emoji: '🍉', color: '#22C55E', points: 20, isBomb: false },
            { name: '手机', emoji: '📱', color: '#A855F7', points: 30, isBomb: false },
            { name: '周五', emoji: '🎉', color: '#EAB308', points: 40, isBomb: false },
            { name: '带薪拉屎', emoji: '🚽', color: '#F1F5F9', points: 15, isBomb: false },
            { name: '早退', emoji: '🏃', color: '#F59E0B', points: 25, isBomb: false },
            { name: '年终奖', emoji: '💰', color: '#FACC15', points: 100, isBomb: false },
            { name: '老板来了', emoji: '🦈', color: '#000000', points: -80, isBomb: true },
            { name: '紧急会议', emoji: '💣', color: '#171717', points: -80, isBomb: true },
        ]
    }
};

// Mood Configurations - English
const MOOD_CONFIG_EN: Record<Exclude<MoodType, 'AI_GENERATED'>, LevelConfig> = {
    ANGRY: {
        label: "RAGE MODE",
        description: "The world is too loud. Silence it!",
        buttonText: "DESTROY!",
        themeColor: "from-red-500 to-orange-600",
        gradient: "bg-gradient-to-br from-red-900 via-red-800 to-orange-900",
        bgStyle: "contrast(1.2) saturate(1.2)", 
        interactionType: 'SLICE',
        visualTheme: 'DESTRUCTION',
        musicBpm: 170,
        musicTheme: 'HEAVY_METAL',
        items: [
            { name: 'BAD BOSS', emoji: '👹', color: '#EF4444', points: 50, isBomb: false },
            { name: 'BUGS', emoji: '🪲', color: '#F97316', points: 40, isBomb: false },
            { name: 'CRASH', emoji: '💻', color: '#64748B', points: 30, isBomb: false },
            { name: 'TROLLS', emoji: '😤', color: '#EA580C', points: 35, isBomb: false },
            { name: 'LIES', emoji: '🤥', color: '#EAB308', points: 25, isBomb: false },
            { name: 'MEETING', emoji: '📢', color: '#475569', points: 30, isBomb: false },
            { name: 'SPAM', emoji: '📧', color: '#7C3AED', points: 20, isBomb: false },
            { name: 'TRAFFIC', emoji: '🚗', color: '#1E293B', points: 60, isBomb: false },
            { name: 'FIRED', emoji: '💣', color: '#000000', points: -100, isBomb: true },
            { name: 'DEADLINE', emoji: '⏰', color: '#000000', points: -100, isBomb: true },
        ]
    },
    SAD: {
        label: "GLOOM MODE",
        description: "Tired... just want to be alone...",
        buttonText: "Sigh...",
        themeColor: "from-slate-400 to-blue-500",
        gradient: "bg-gradient-to-b from-slate-800 via-blue-900 to-black",
        bgStyle: "grayscale(0.6) contrast(1.1)", 
        interactionType: 'SLICE',
        visualTheme: 'SAD_RAIN',
        musicBpm: 85,
        musicTheme: 'LO_FI',
        items: [
            { name: 'OVERTIME', emoji: '🌚', color: '#475569', points: 20, isBomb: false },
            { name: 'COMMUTE', emoji: '🚌', color: '#64748B', points: 15, isBomb: false },
            { name: 'POOR', emoji: '💸', color: '#94A3B8', points: 25, isBomb: false },
            { name: 'INSOMNIA', emoji: '💤', color: '#6366F1', points: 10, isBomb: false },
            { name: 'STRESS', emoji: '🌀', color: '#3B82F6', points: 30, isBomb: false },
            { name: 'MONDAY', emoji: '📅', color: '#1E293B', points: 40, isBomb: false },
            { name: 'TIRED', emoji: '😫', color: '#64748B', points: 20, isBomb: false },
            { name: 'LONELY', emoji: '🍂', color: '#B45309', points: 20, isBomb: false },
            { name: 'GHOSTED', emoji: '🕊️', color: '#F1F5F9', points: 15, isBomb: false },
            { name: 'HR CHAT', emoji: '💣', color: '#000000', points: -50, isBomb: true },
        ]
    },
    HAPPY: {
        label: "CHILL MODE",
        description: "Work hard, play harder!",
        buttonText: "Let's Go!",
        themeColor: "from-teal-400 to-cyan-500",
        gradient: "bg-gradient-to-br from-teal-800 via-cyan-700 to-blue-900",
        bgStyle: "brightness(1.1) saturate(1.1)", 
        interactionType: 'COLLECT',
        visualTheme: 'UNDERWATER',
        musicBpm: 110,
        musicTheme: 'ARCADE',
        items: [
            { name: 'SNACKS', emoji: '🧋', color: '#F97316', points: 10, isBomb: false },
            { name: 'FISH', emoji: '🐟', color: '#0EA5E9', points: 50, isBomb: false },
            { name: 'GOSSIP', emoji: '🍉', color: '#22C55E', points: 20, isBomb: false },
            { name: 'PHONE', emoji: '📱', color: '#A855F7', points: 30, isBomb: false },
            { name: 'FRIDAY', emoji: '🎉', color: '#EAB308', points: 40, isBomb: false },
            { name: 'BREAK', emoji: '🚽', color: '#F1F5F9', points: 15, isBomb: false },
            { name: 'LEAVE', emoji: '🏃', color: '#F59E0B', points: 25, isBomb: false },
            { name: 'BONUS', emoji: '💰', color: '#FACC15', points: 100, isBomb: false },
            { name: 'BOSS', emoji: '🦈', color: '#000000', points: -80, isBomb: true },
            { name: 'MEETING', emoji: '💣', color: '#171717', points: -80, isBomb: true },
        ]
    }
};

export const getMoodConfigs = (lang: Language) => {
    return lang === 'zh' ? MOOD_CONFIG_ZH : MOOD_CONFIG_EN;
};

// Colors to assign to user-defined custom inputs
export const CUSTOM_ITEM_COLORS = [
    '#F43F5E', // Rose
    '#14B8A6', // Teal
    '#F59E0B', // Amber
    '#8B5CF6', // Violet
    '#06B6D4', // Cyan
    '#F97316', // Orange
];
