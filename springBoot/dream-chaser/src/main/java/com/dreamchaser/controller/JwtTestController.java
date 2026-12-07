
package com.dreamchaser.controller;

import com.dreamchaser.common.Result;
import com.dreamchaser.context.BaseContext;
import com.dreamchaser.utils.JwtUtil;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/jwt")
public class JwtTestController {

    private final JwtUtil jwtUtil;

    public JwtTestController(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    @GetMapping("/test")
    public Result<String> test() {

        String token = jwtUtil.generateToken(1L, "zhangsan");

        return Result.success(token);
    }


    @GetMapping("/parse")
    public Result<String> parse() {

        // 先生成一个测试 Token
        String token = jwtUtil.generateToken(1L, "zhangsan");

        // 从 Token 中解析用户名
        String username = jwtUtil.getUsernameFromToken(token);

        // 从 Token 中解析用户 ID
        Long userId = jwtUtil.getUserIdFromToken(token);

        return Result.success(
                "用户名：" + username + "，用户ID：" + userId
        );
    }

    @GetMapping("/validate")
    public Result<Boolean> validate() {

        // 生成一个正常的 Token
        String token = jwtUtil.generateToken(1L, "zhangsan");

        // 验证 Token
        boolean valid = jwtUtil.validateToken(token);

        return Result.success(valid);
    }

    @GetMapping("/validate-invalid")
    public Result<Boolean> validateInvalid() {

        // 故意使用一个错误的 Token
        String token = "this-is-an-invalid-token";

        boolean valid = jwtUtil.validateToken(token);

        return Result.success(valid);
    }

    @GetMapping("/validate-token")
    public Result<Boolean> validateToken(
            @RequestParam String token) {

        boolean valid = jwtUtil.validateToken(token);

        return Result.success(valid);
    }

    @GetMapping("/current-user")
    public Result<Long> getCurrentUser() {

        // 获取当前登录用户的 ID
        Long userId = BaseContext.getCurrentId();

        return Result.success(userId);
    }

}
