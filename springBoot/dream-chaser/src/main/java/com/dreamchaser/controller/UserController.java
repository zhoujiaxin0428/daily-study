package com.dreamchaser.controller;

import com.dreamchaser.dto.LoginRequest;
import com.dreamchaser.dto.LoginResponse;
import com.dreamchaser.entity.User;
import com.dreamchaser.exception.BusinessException;
import com.dreamchaser.common.Result;
import com.dreamchaser.dto.RegisterRequest;
import com.dreamchaser.service.UserService;
import com.dreamchaser.utils.JwtUtil;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;
    private final JwtUtil jwtUtil;

    public UserController(UserService userService, JwtUtil jwtUtil) {
        this.userService = userService;
        this.jwtUtil = jwtUtil;
    }
    @PostMapping("/register")
    public Result<Boolean> register(
            @Valid @RequestBody RegisterRequest request) {

        boolean success = userService.register(
                request.getUsername(),
                request.getPassword()
        );

        if (!success) {
            throw new BusinessException("用户名已存在");
        }

        return Result.success(true);
    }

    @PostMapping("/login")
    public Result<LoginResponse> login(
            @Valid @RequestBody LoginRequest request) {

        // 1. 验证用户名和密码
        User user = userService.login(
                request.getUsername(),
                request.getPassword()
        );

        // 2. 生成 JWT Token
        String token = jwtUtil.generateToken(
                user.getId(),
                user.getUsername()
        );

        // 3. 创建登录响应对象
        LoginResponse response = new LoginResponse(
                user.getId(),
                user.getUsername(),
                token
        );

        // 4. 返回登录结果
        return Result.success(response);
    }

}