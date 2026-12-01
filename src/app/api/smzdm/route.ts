/**
 * @Description: 什么值得买-热榜（官网 /top/ 页面服务端渲染，HTML 解析）
 */
import type { HotListItem } from '@/types'

import * as cheerio from 'cheerio'

import { fetchText, isManualRefresh } from '@/lib/request'
import { errorResponse, successResponse } from '@/lib/response'

export async function GET(request: Request) {
  // 官方 url
  const url = 'https://www.smzdm.com/top/'

  try {
    // 请求数据
    const responseBody = await fetchText(url, { refresh: isManualRefresh(request) })

    const $ = cheerio.load(responseBody)
    // 热榜卡片：链接指向 /p/<文章id>/；同文章多入口按 id 去重
    const seen = new Set<string>()
    const result: HotListItem[] = []

    $('a[href*="smzdm.com/p/"]').each((_i, item) => {
      const dom = $(item)
      const href = dom.attr('href') || ''

      // 评论数等统计链接指向 /p/<id>/#comments，与标题链接同 id，按片段排除以免抢占标题
      if (href.includes('#')) {
        return
      }

      const id = href.match(/smzdm\.com\/p\/(\d+)/)?.[1]

      if (!id || seen.has(id)) {
        return
      }

      // 标题：旧版位于 .feed-hot-title 子元素内，改版后文本直接落在 <a> 自身（内含标签图片，取其文本即可）
      const title = (dom.find('.feed-hot-title').text() || dom.text()).replace(/\s+/g, ' ').trim()

      if (!title) {
        return
      }

      seen.add(id)

      result.push({
        id,
        title,
        url: `https://www.smzdm.com/p/${id}/`,
        mobileUrl: `https://www.smzdm.com/p/${id}/`,
      })
    })

    return successResponse(result)
  } catch (error) {
    console.error('上游请求失败：', error)

    return errorResponse()
  }
}
