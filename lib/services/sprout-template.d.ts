/**
 * 发芽报告 HTML 模板（原样内嵌，来自 sprout-report-1.0.0 技能包的 template.html）。
 *
 * 为什么内嵌而不是运行时读文件：插件的 lib 目录位置随宿主安装方式变化，
 * 内嵌后生成链路零文件 IO；模板无反引号、无插值语法，可安全放进 TS 模板字符串。
 * 占位符由生成会话里的模型按任务说明填充，服务端只做围栏剥离与完整性校验。
 */
export declare const SPROUT_TEMPLATE: string;
