
# TravelBudget Japan

## 智慧旅遊預算規劃與風險決策系統

以台灣赴日旅客為研究對象，結合日本官方觀光消費統計、蒙地卡羅模擬與個人化預算調整演算法，開發互動式旅遊預算網站，協助旅客規劃消費預算及降低超支風險。

## Project Objectives｜研究目的

- 根據日本官方觀光統計提供旅遊預算參考。
- 分析台灣赴日旅客的消費結構及歷年趨勢。
- 透過蒙地卡羅模擬估計超支機率及建議備用金。
- 根據消費偏好與最低支出限制提供預算調整建議。
- 比較同比例削減法與個人化預算調整法。

## Website Features｜網站功能

- 旅遊基本資訊及預算設定
- 官方統計資料自動預算推薦
- 旅遊消費結構分析
- 超支機率與備用金計算
- 個人化預算調整建議
- 預算調整前後比較

## Data Sources｜資料來源

- [Japan National Tourism Organization (JNTO)](https://statistics.jnto.go.jp/en/graph/)
- [Japan Tourism Agency (JTA)](https://www.mlit.go.jp/kankocho/)
- [Bank of Taiwan（預定匯率資料來源）](https://rate.bot.com.tw/xrt/history?Lang=zh-TW)

預計使用的資料：

- 台灣赴日旅客各類別人均消費
- 台灣赴日旅客平均停留時間
- 歷史日圓兌台幣匯率

官方平均消費資料與模擬波動參數將分開標示。

## Methodology｜研究方法

- Descriptive Statistics（描述統計）
- Monte Carlo Simulation（蒙地卡羅模擬）
- Lognormal Distribution（對數常態分布）
- Sensitivity Analysis（敏感度分析）
- Personalized Budget Allocation（個人化預算分配）

## Technologies｜使用工具

- R: Monte Carlo Simulation and Statistical Analysis
- Python: Data Processing and Budget Allocation
- HTML / CSS / JavaScript: Interactive Website
- ChatGPT: AI-assisted Development
- GitHub: Version Control

## Research Limitations｜研究限制

官方觀光消費統計主要提供旅客平均支出，
無法直接代表個別旅客的實際消費分布。

本研究將透過不同支出波動情境進行模擬，
估計模型假設下的超支風險。

網站提供的預算建議僅供旅遊規劃參考，
不代表即時旅遊價格或實際消費保證。

## Project Status｜專案進度

- [x] Project topic and initial proposal
- [ ] Official data collection
- [ ] Data cleaning and integration
- [ ] R statistical simulation
- [ ] Python budget adjustment algorithm
- [ ] Website development
- [ ] AI Workflow and AI Skill
- [ ] Testing and validation
- [ ] GitHub Pages deployment
- [ ] Final report and presentation

## Academic Project｜課程專題

國立政治大學 統計學系

115-1 程式設計與統計軟體期末專題

Individual Project（個人專題）

---

This project is currently under development.
