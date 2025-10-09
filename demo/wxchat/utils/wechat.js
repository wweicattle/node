const axios = require('axios');

/**
 * 微信登录 - 通过code换取网页授权access_token和openid
 * @param {string} code - 登录凭证
 * @returns {Promise<Object>} 微信返回的结果
 */
const getAccessToken = async (code) => {
  try {
    // 注意：这里应该是真实的微信API地址
    // https://api.weixin.qq.com/sns/jscode2session?appid=APPID&secret=SECRET&js_code=JSCODE&grant_type=authorization_code
    const appId = process.env.WECHAT_APP_ID;
    const appSecret = process.env.WECHAT_APP_SECRET;
    
    // 模拟微信API响应
    // 在实际应用中，你需要取消注释下面的代码并移除模拟部分
    /*
    const response = await axios.get(`https://api.weixin.qq.com/sns/jscode2session`, {
      params: {
        appid: appId,
        secret: appSecret,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });
    
    return response.data;
    */
   
    // 模拟数据用于演示
    return {
      openid: `openid_${Math.floor(Math.random() * 1000000)}`,
      session_key: `session_key_${Math.floor(Math.random() * 1000000)}`,
      unionid: `unionid_${Math.floor(Math.random() * 1000000)}` // 可选
    };
  } catch (error) {
    throw new Error('获取微信授权失败');
  }
};

module.exports = {
  getAccessToken
};