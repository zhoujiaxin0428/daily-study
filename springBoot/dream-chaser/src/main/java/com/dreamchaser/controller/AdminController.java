package com.dreamchaser.controller;

import com.dreamchaser.common.Result;
import com.dreamchaser.entity.User;
import com.dreamchaser.mapper.UserMapper;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin")
public class AdminController {

    private final UserMapper userMapper;

    public AdminController(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    @GetMapping("/users")
    public Result<List<User>> getAllUsers() {

        List<User> users = userMapper.selectList(null);

        // 不允许把密码哈希返回给前端
        users.forEach(user -> user.setPassword(null));

        return Result.success(users);
    }
}