
package com.dreamchaser.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.dreamchaser.entity.User;
import com.dreamchaser.exception.BusinessException;
import com.dreamchaser.mapper.UserMapper;
import com.dreamchaser.service.UserService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class UserServiceImpl implements UserService {

    private final UserMapper userMapper;

    private final BCryptPasswordEncoder passwordEncoder =
            new BCryptPasswordEncoder();

    public UserServiceImpl(UserMapper userMapper) {
        this.userMapper = userMapper;
    }

    // 用户注册
    @Override
    public boolean register(String username, String password) {

        // 检查用户名是否已经存在
        User existingUser = getByUsername(username);

        if (existingUser != null) {
            throw new BusinessException("用户名已存在");
        }

        // 创建用户对象
        User user = new User();

        user.setUsername(username);

        // 对密码进行 BCrypt 加密
        user.setPassword(passwordEncoder.encode(password));

        // 保存到数据库
        return userMapper.insert(user) > 0;
    }

    // 根据用户名查询用户
    @Override
    public User getByUsername(String username) {

        LambdaQueryWrapper<User> wrapper =
                new LambdaQueryWrapper<>();

        wrapper.eq(User::getUsername, username);

        return userMapper.selectOne(wrapper);
    }

    // 用户登录
    @Override
    public User login(String username, String password) {

        // 根据用户名查询用户
        User user = getByUsername(username);

        // 用户不存在，或者密码不正确
        if (user == null ||
                !passwordEncoder.matches(
                        password,
                        user.getPassword())) {

            throw new BusinessException("用户名或密码错误");
        }

        return user;
    }
}
