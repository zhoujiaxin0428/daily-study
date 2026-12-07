package com.dreamchaser.service;

import com.dreamchaser.entity.User;

public interface UserService {

    // 用户注册
    boolean register(String username, String password);

    // 根据用户名查询用户
    User getByUsername(String username);

    // 用户登录
    User login(String username, String password);
}