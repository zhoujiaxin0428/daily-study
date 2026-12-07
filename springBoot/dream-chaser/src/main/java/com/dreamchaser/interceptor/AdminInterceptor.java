package com.dreamchaser.interceptor;

import com.dreamchaser.context.BaseContext;
import com.dreamchaser.entity.User;
import com.dreamchaser.mapper.UserMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
public class AdminInterceptor implements HandlerInterceptor {

    private final UserMapper userMapper;

    public AdminInterceptor(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    @Override
    public boolean preHandle(
            HttpServletRequest request,
            HttpServletResponse response,
            Object handler
    ) throws Exception {

        Long userId = BaseContext.getCurrentId();

        if (userId == null) {
            response.setStatus(401);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"code\":401,\"message\":\"请先登录\",\"data\":null}"
            );
            return false;
        }

        User user = userMapper.selectById(userId);

        if (user == null || !"ADMIN".equals(user.getRole())) {
            response.setStatus(403);
            response.setContentType("application/json;charset=UTF-8");
            response.getWriter().write(
                    "{\"code\":403,\"message\":\"没有管理员权限\",\"data\":null}"
            );
            return false;
        }

        return true;
    }
}