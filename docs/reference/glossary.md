# 术语与缩写表

OS：操作系统概论；CO：计算机组成原理；CN：计算机网络技术；MM：多媒体技术及应用。
## 操作系统概论 {#os}

| 术语 | 含义 | 章节 |
| --- | --- | --- |
| OS | 操作系统 | [操作系统概论第1章](../courses/operating-systems/chapter-01.md) |
| PCB | 进程控制块 | [操作系统概论第2章](../courses/operating-systems/chapter-02.md#s2) |
| P/V | P 等待、V 发信号 | [操作系统概论第2章](../courses/operating-systems/chapter-02.md#s10) |
| Mesa | 条件通知后重新竞争锁 | [操作系统概论第2章](../courses/operating-systems/chapter-02.md#s12) |
| FCFS | 先来先服务 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md#s4) · [调度实验](../labs/scheduling.md) |
| RR | 时间片轮转 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md#s4) |
| EDF | 最早截止时间优先 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md#s5) |
| LLF | 最小松弛度优先 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md#s5) |
| Need | 最大剩余资源需求 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md#s10) · [安全性练习](../labs/banker.md) |
| Allocation | 当前已分配资源量 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md#s10) |
| 页号 / 页内偏移 | 分页地址两段，转换保留偏移 | [操作系统概论第4章](../courses/operating-systems/chapter-04.md#s4) · [地址转换](../labs/address.md) |
| TLB | 地址转换缓存 | [操作系统概论第4章](../courses/operating-systems/chapter-04.md#s5) |
| FIFO | 淘汰最早装入的页 | [操作系统概论第4章](../courses/operating-systems/chapter-04.md#s10) · [置换练习](../labs/paging.md) |
| LRU | 淘汰最久未访问的页 | [操作系统概论第4章](../courses/operating-systems/chapter-04.md#s10) |
| OPT | 淘汰未来最晚再用的页 | [操作系统概论第4章](../courses/operating-systems/chapter-04.md#s10) |
| FAT | 文件分配表，记簇链 | [操作系统概论第5章](../courses/operating-systems/chapter-05.md#s5) |
| i 结点 | 记文件属性与数据位置 | [操作系统概论第5章](../courses/operating-systems/chapter-05.md#s7) |
| SPOOLing | 磁盘队列暂存设备作业 | [操作系统概论第6章](../courses/operating-systems/chapter-06.md#s6) |
| SPF | 短进程优先，选择预计服务时间最短的就绪任务 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md) |
| HRRN | 高响应比优先，综合等待时间与服务时间选择 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md) |
| SRT | 最短剩余时间优先，按剩余执行时间抢占 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md) |
| RTC / PIT | 实时时钟 / 可编程间隔定时器 | [操作系统概论第2章](../courses/operating-systems/chapter-02.md) |
| 信号量 | 用 P、V 原语协调等待、资源计数与互斥 | [操作系统概论第2章](../courses/operating-systems/chapter-02.md) |
| 死锁 | 一组进程相互等待彼此占有的资源 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md) |
| 银行家算法 | 先试分配，再检查系统是否存在安全序列 | [操作系统概论第3章](../courses/operating-systems/chapter-03.md) |
| 页面置换 | 内存无空闲页框时选择被淘汰的页 | [操作系统概论第4章](../courses/operating-systems/chapter-04.md) |
| 磁盘调度 | 按策略安排待处理的磁盘访问请求 | [操作系统概论第6章](../courses/operating-systems/chapter-06.md) |
| SSTF | 最短寻道时间优先，选择离当前磁头最近的请求 | [操作系统概论第6章](../courses/operating-systems/chapter-06.md) |
| SCAN / LOOK | 扫描到边界后折返 / 到该方向最后请求后折返 | [操作系统概论第6章](../courses/operating-systems/chapter-06.md) |
| C-SCAN / C-LOOK | 仅沿一个方向服务；分别到边界或最后请求后回绕 | [操作系统概论第6章](../courses/operating-systems/chapter-06.md) |

## 计算机组成原理 {#co}

| 术语 | 含义 | 章节 |
| --- | --- | --- |
| PC | 程序计数器，记指令位置 | [计算机组成原理第1章](../courses/computer-organization/chapter-01.md#s4) |
| IR | 暂存当前指令 | [计算机组成原理第1章](../courses/computer-organization/chapter-01.md#s4) |
| ISA | 指令集体系结构，约定机器级行为 | [计算机组成原理第1章](../courses/computer-organization/chapter-01.md#s3) |
| CPI | 每条指令平均时钟周期 | [计算机组成原理第1章](../courses/computer-organization/chapter-01.md#s5) |
| BCD | 十进制逐位编码 | [计算机组成原理第2章](../courses/computer-organization/chapter-02.md#s1) |
| ALU | 算术逻辑单元 | [计算机组成原理第2章](../courses/computer-organization/chapter-02.md#s7) |
| 进位 / 有符号溢出 | 无符号进位 / 带符号越界，判据不同 | [计算机组成原理第2章](../courses/computer-organization/chapter-02.md#s7) · [补码练习](../labs/complement.md) |
| EA | 有效地址，由寻址方式定 | [计算机组成原理第3章](../courses/computer-organization/chapter-03.md#s2) |
| RAW | 先写后读的真依赖，寄存器重命名无效 | [计算机组成原理第4章](../courses/computer-organization/chapter-04.md#s6) |
| SRAM | 静态随机存储器，通电保持 | [计算机组成原理第5章](../courses/computer-organization/chapter-05.md#s2) |
| DRAM | 动态随机存储器，需刷新 | [计算机组成原理第5章](../courses/computer-organization/chapter-05.md#s2) |
| Cache | 高速缓存，按块存主存副本 | [计算机组成原理第5章](../courses/computer-organization/chapter-05.md#s5) · [映射练习](../labs/cache.md) |
| AMAT | 平均存储访问时间 | [计算机组成原理第5章](../courses/computer-organization/chapter-05.md#s5) |
| DMA | 直接存储器访问，设备侧或专用引擎搬运 | [计算机组成原理第6章](../courses/computer-organization/chapter-06.md#s5) |
| IOMMU | I/O 地址转换与设备隔离 | [计算机组成原理第6章](../courses/computer-organization/chapter-06.md#s5) |
| MIPS（性能指标） | 每秒执行的百万条指令；与同名指令集区分 | [计算机组成原理第1章](../courses/computer-organization/chapter-01.md) |
| MIPS（指令集） | 本课程用于讲解 R、I、J 编码与 Load/Store 的指令集实例 | [计算机组成原理第3章](../courses/computer-organization/chapter-03.md) |
| CISC / RISC | 复杂指令集 / 精简指令集，须结合编码和实现比较 | [计算机组成原理第3章](../courses/computer-organization/chapter-03.md) |
| VLIW | 超长指令字，由编译器安排静态多发射 | [计算机组成原理第4章](../courses/computer-organization/chapter-04.md) |
| RAID / SSD | 磁盘阵列 / 固态硬盘；RAID 0 本身无冗余 | [计算机组成原理第6章](../courses/computer-organization/chapter-06.md) |
| PCI-Express | 串行互连，带宽须注明代际、通道数、编码及方向 | [计算机组成原理第6章](../courses/computer-organization/chapter-06.md) |
| MAR / MDR | 存储器地址寄存器 / 存储器数据寄存器 | [计算机组成原理第4章](../courses/computer-organization/chapter-04.md) |

## 计算机网络技术 {#cn}

| 术语 | 含义 | 章节 |
| --- | --- | --- |
| LAN / WAN | 局域网 / 广域网，范围与速率无关 | [计算机网络技术第1章](../courses/computer-networks/chapter-01.md#s2) |
| Baud / bit/s | 每秒码元数 / 每秒比特数 | [计算机网络技术第2章](../courses/computer-networks/chapter-02.md#s3) |
| PCM | 抽样、量化、编码，各改一维 | [计算机网络技术第2章](../courses/computer-networks/chapter-02.md#s6) |
| FDM / TDM / WDM / CDM | 按频带、时间、波长、码片复用 | [计算机网络技术第2章](../courses/computer-networks/chapter-02.md#s7) |
| ARQ / FEC | 反馈重传 / 前向纠错 | [计算机网络技术第2章](../courses/computer-networks/chapter-02.md#s8) |
| PDU / SDU / PCI | 本层协议单元 / 上层数据 / 控制信息 | [计算机网络技术第3章](../courses/computer-networks/chapter-03.md#s2) |
| TCP / UDP | 连接可靠 / 无连接报文 | [计算机网络技术第3章](../courses/computer-networks/chapter-03.md#s4) |
| rwnd / cwnd | 接收窗口 / 拥塞窗口 | [计算机网络技术第3章](../courses/computer-networks/chapter-03.md#s6) |
| CSMA/CD / CSMA/CA | 以太网冲突检测 / 无线冲突避免 | [计算机网络技术第4章](../courses/computer-networks/chapter-04.md#s7) |
| MAC / VLAN / Trunk | 链路地址 / 广播域 / 跨交换机承载 | [计算机网络技术第4章](../courses/computer-networks/chapter-04.md#s5) |
| CIDR | 前缀界定地址块，可路由聚合 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md#s5) |
| NAT | 地址转换与返回映射 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md#s6) |
| ARP / DHCP | 链路地址解析 / 动态配置分配 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md#s8) |
| ICMP / IGMP | 差错与查询 / 多播成员关系 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md#s8) |
| DNS / URL / HTTP | 名字解析 / 资源定位 / 请求响应 | [计算机网络技术第6章](../courses/computer-networks/chapter-06.md#s5) |
| SMTP / POP3 / IMAP | 邮件发送 / 读取 / 管理 | [计算机网络技术第6章](../courses/computer-networks/chapter-06.md#s4) |
| Cookie / Session | 客户端数据 / 服务端会话状态 | [计算机网络技术第6章](../courses/computer-networks/chapter-06.md#s6) |
| SNMP / SMI / MIB | 管理协议 / 对象描述 / 对象库 | [计算机网络技术第7章](../courses/computer-networks/chapter-07.md#s5) |
| OID / Trap | 对象标识 / 代理主动上报 | [计算机网络技术第7章](../courses/computer-networks/chapter-07.md#s5) |
| AD / OU / LDAP | 活动目录 / 组织单位 / 目录访问协议 | [计算机网络技术第8章](../courses/computer-networks/chapter-08.md#s6) |
| IPsec / AH / ESP | 网络层安全：AH 鉴别 / ESP 加密 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md#s6) |
| CA / KDC | 证书签发 / 密钥分配中心 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md#s4) |
| QoS | 服务质量，按业务需求安排网络资源和传输服务 | [计算机网络技术第1章](../courses/computer-networks/chapter-01.md) |
| CRC / FCS | 循环冗余检验 / 帧检验序列，检验算法与承载检验值的字段不同 | [计算机网络技术第4章](../courses/computer-networks/chapter-04.md) |
| LLC | 逻辑链路控制子层，位于 MAC 子层之上 | [计算机网络技术第4章](../courses/computer-networks/chapter-04.md) |
| BSS / ESS | 基本服务集 / 多个基本服务集互联形成的扩展服务集 | [计算机网络技术第4章](../courses/computer-networks/chapter-04.md) |
| SSID / AP | 服务集标识符 / 无线接入点 | [计算机网络技术第4章](../courses/computer-networks/chapter-04.md) |
| VID | VLAN 标记中标识虚拟局域网的字段 | [计算机网络技术第4章](../courses/computer-networks/chapter-04.md) |
| MTU | 最大传输单元，约束链路可承载的数据量 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md) |
| TTL | IPv4 生存时间，每次路由转发递减 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md) |
| DF / MF | IPv4 禁止分片标志 / 更多分片标志 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md) |
| RIP / OSPF / BGP | 距离向量域内路由 / 链路状态域内路由 / 自治系统间路由 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md) |
| IGP / EGP | 内部网关协议 / 外部网关协议类别 | [计算机网络技术第5章](../courses/computer-networks/chapter-05.md) |
| BER（网络管理） | 基本编码规则，用类型、长度、值表示管理数据 | [计算机网络技术第7章](../courses/computer-networks/chapter-07.md) |
| NMS | 网络管理系统，整合监测、告警和管理应用 | [计算机网络技术第7章](../courses/computer-networks/chapter-07.md) |
| SAM | 本机账户信息使用的安全账户数据库 | [计算机网络技术第8章](../courses/computer-networks/chapter-08.md) |
| PKI | 公钥基础设施，借助证书绑定身份与公钥 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md) |
| DES / IDEA | 教材列举的两种对称密钥密码算法 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md) |
| RSA | 非对称密钥密码算法，使用公钥和私钥 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md) |
| MD5 / SHA | 报文摘要算法名称；具体算法与版本须分别判断 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md) |
| SSL / TLS | 安全套接字层 / 传输层安全协议，用于建立受保护的通信通道 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md) |
| SA | IPsec 安全关联，记录单向通信所需的安全参数 | [计算机网络技术第9章](../courses/computer-networks/chapter-09.md) |

## 多媒体技术及应用 {#multimedia}

| 术语 | 含义 | 章节 |
| --- | --- | --- |
| 表示媒体 / 存储媒体 | 编码形式 / 保存数据的实体 | [多媒体技术及应用第1章](../courses/multimedia-technology/chapter-01.md#s1) |
| 实时 / 顺序流式传输 | 按时间送达 / 顺序下载边播放 | [多媒体技术及应用第1章](../courses/multimedia-technology/chapter-01.md#s5) |
| 输入码 / 机内码（内部编码） / 字形 | 输入选择 / 机内表示 / 字体决定的显示字形 | [多媒体技术及应用第3章](../courses/multimedia-technology/chapter-03.md#s2) · [字形见第3节](../courses/multimedia-technology/chapter-03.md#s3) |
| OCR | 页图识别字符，仍需对照原页 | [多媒体技术及应用第3章](../courses/multimedia-technology/chapter-03.md#s6) |
| 像素尺寸 / ppi / dpi | 像素数、每英寸像素数、每英寸点数 | [多媒体技术及应用第4章](../courses/multimedia-technology/chapter-04.md#s2) |
| 颜色深度（位深） / 像素数据量 | 每像素位数 / 未压缩像素数据总字节（不含文件头等开销） | [多媒体技术及应用第4章](../courses/multimedia-technology/chapter-04.md#s5) |
| 采样 / 量化 / 编码 | 时间取样 / 幅值离散 / 二进制表示 | [多媒体技术及应用第5章](../courses/multimedia-technology/chapter-05.md#s2) |
| PCM 数据量 | 未压缩采样字节，需采样率等四参数 | [多媒体技术及应用第5章](../courses/multimedia-technology/chapter-05.md#s3) |
| MIDI | 演奏消息，不含波形采样 | [多媒体技术及应用第5章](../courses/multimedia-technology/chapter-05.md#s4) |
| 制式 / 编码 / 文件格式 | 信号组织 / 压缩方法 / 文件封装 | [多媒体技术及应用第6章](../courses/multimedia-technology/chapter-06.md#s3) |
| 工程 / 输出 | 剪辑工程 / 交付成品 | [多媒体技术及应用第6章](../courses/multimedia-technology/chapter-06.md#s4) |
| 普通帧 / 关键帧 / 空白关键帧 | 延续 / 定义内容或变化 / 空白、不继承左侧内容 | [多媒体技术及应用第7章](../courses/multimedia-technology/chapter-07.md#s5) |
| 动作补间 / 形状补间 | 属性变化 / 轮廓变形 | [多媒体技术及应用第7章](../courses/multimedia-technology/chapter-07.md#s6) |
| 文档相对路径 | 从当前文档所在文件夹算起 | [多媒体技术及应用第8章](../courses/multimedia-technology/chapter-08.md#s7) |
| 导航图 / 情节串联图板（屏幕脚本） | 内容关系与跳转 / 各屏要素 | [多媒体技术及应用第9章](../courses/multimedia-technology/chapter-09.md#s5) |

## 跨课程专题 {#cross}

| 术语 | 含义 | 章节 |
| --- | --- | --- |
| IPC（OS） | 进程间通信，操作系统用消息、管道或共享内存协调进程 | [操作系统概论第2章](../courses/operating-systems/chapter-02.md#s13) |
| IPC（CO） | 每周期完成的指令条数，是 CPI 的倒数 | [计算机组成原理第4章](../courses/computer-organization/chapter-04.md#s7) |
