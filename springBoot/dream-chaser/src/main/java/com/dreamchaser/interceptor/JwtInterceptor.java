
package com.dreamchaser.interceptor;

import com.dreamchaser.context.BaseContext;
import com.dreamchaser.utils.JwtUtil;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class JwtInterceptor implements HandlerInterceptor {

    private final JwtUtil jwtUtil;

    public JwtInterceptor(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }


    @Override
    public boolean preHandle(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler) throws Exception {

        // 1. 获取请求头中的 Authorization
        String authorization = request.getHeader("Authorization");

        // 2. 判断 Token 是否存在，以及格式是否正确
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"code\":401,\"message\":\"请先登录\",\"data\":null}"
            );
            return false;
        }

        // 3. 提取真正的 Token
        String token = authorization.substring(7);

        // 4. 验证 Token
        if (!jwtUtil.validateToken(token)) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"code\":401,\"message\":\"登录状态无效或已过期\",\"data\":null}"
            );
            return false;
        }
// 从 Token 中获取用户 ID
        Long userId = jwtUtil.getUserIdFromToken(token);

// 将用户 ID 保存到当前线程
        BaseContext.setCurrentId(userId);
        // 5. Token 有效，放行
        return true;
    }


    @Override
    public void afterCompletion(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler,
            Exception ex) throws Exception {

        // 请求结束后，清理当前线程中的用户 ID
        BaseContext.removeCurrentId();
    }

}


