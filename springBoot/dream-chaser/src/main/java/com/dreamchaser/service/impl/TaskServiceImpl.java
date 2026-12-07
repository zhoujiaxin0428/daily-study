
package com.dreamchaser.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.dreamchaser.context.BaseContext;
import com.dreamchaser.dto.TaskPageQuery;
import com.dreamchaser.entity.Task;
import com.dreamchaser.exception.BusinessException;
import com.dreamchaser.mapper.TaskMapper;
import com.dreamchaser.service.TaskService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class TaskServiceImpl implements TaskService {

    private final TaskMapper taskMapper;

    public TaskServiceImpl(TaskMapper taskMapper) {
        this.taskMapper = taskMapper;
    }

    // 获取当前登录用户 ID
    private Long getCurrentUserId() {
        Long userId = BaseContext.getCurrentId();

        if (userId == null) {
            throw new BusinessException("请先登录");
        }

        return userId;
    }

    // 查询当前用户的所有任务
    @Override
    public List<Task> getAllTasks() {

        Long userId = getCurrentUserId();

        LambdaQueryWrapper<Task> wrapper =
                new LambdaQueryWrapper<>();

        wrapper.eq(Task::getUserId, userId);

        return taskMapper.selectList(wrapper);
    }

    // 创建任务
    @Override
    public Task createTask(String name) {

        Long userId = getCurrentUserId();

        Task task = new Task();

        task.setName(name);
        task.setCompleted(false);
        task.setUserId(userId);

        taskMapper.insert(task);

        return task;
    }

    // 修改当前用户的任务
    @Override
    public boolean updateTask(
            Integer id,
            String name,
            Boolean completed,
            Integer version
    ) {

        Long userId = getCurrentUserId();

        // 1. 创建需要更新的任务对象
        Task task = new Task();

        task.setId(id);
        task.setName(name);
        task.setCompleted(completed);
        task.setVersion(version);

        // 2. 添加更新条件
        LambdaUpdateWrapper<Task> wrapper =
                new LambdaUpdateWrapper<>();

        wrapper.eq(Task::getId, id)
                .eq(Task::getUserId, userId);

        // 3. 执行更新
        // MyBatis-Plus 乐观锁插件会检查 version
        int result = taskMapper.update(task, wrapper);

        // 4. 更新失败
        if (result == 0) {
            throw new BusinessException(
                    "任务不存在、无权修改或版本已过期，请刷新后重试"
            );
        }

        return true;
    }

    // 删除当前用户的任务
    @Override
    public boolean deleteTask(Integer id) {

        Long userId = getCurrentUserId();

        LambdaQueryWrapper<Task> wrapper =
                new LambdaQueryWrapper<>();

        wrapper.eq(Task::getId, id)
                .eq(Task::getUserId, userId);

        return taskMapper.delete(wrapper) > 0;
    }


    @Override
    public IPage<Task> getTaskPage(TaskPageQuery query) {

        Long userId = getCurrentUserId();

        // 限制页码和每页数量
        int pageNum = query.getPage() == null
                ? 1 : Math.max(query.getPage(), 1);

        int pageSize = query.getPageSize() == null
                ? 10 : Math.min(Math.max(query.getPageSize(), 1), 100);

        // 创建分页对象
        Page<Task> page = new Page<>(pageNum, pageSize);

        // 创建查询条件
        LambdaQueryWrapper<Task> wrapper =
                new LambdaQueryWrapper<>();

        // 必须限制当前用户
        wrapper.eq(Task::getUserId, userId);

        // 按任务名称模糊搜索
        if (query.getName() != null &&
                !query.getName().trim().isEmpty()) {

            wrapper.like(Task::getName, query.getName().trim());
        }

        // 按完成状态筛选
        if (query.getCompleted() != null) {

            wrapper.eq(Task::getCompleted, query.getCompleted());
        }


        // 排序字段白名单
        String sortField = query.getSortField();

        // 默认按照创建时间排序
        if (sortField == null || sortField.isBlank()) {
            sortField = "createTime";
        }

        // 排序方向
        boolean isAsc = "asc".equalsIgnoreCase(
                query.getSortOrder()
        );

        // 只允许指定字段参与排序
        switch (sortField) {

            case "id":
                wrapper.orderBy(true, isAsc, Task::getId);
                break;

            case "name":
                wrapper.orderBy(true, isAsc, Task::getName);
                break;

            case "createTime":
                wrapper.orderBy(true, isAsc, Task::getCreateTime);
                break;

            default:
                throw new BusinessException("不支持的排序字段");
        }

        // 相同排序值时，使用 ID 作为第二排序条件
        wrapper.orderByDesc(Task::getId);


        // 执行分页查询
        return taskMapper.selectPage(page, wrapper);
    }

    @Override
    @Transactional(rollbackFor = Exception.class)
    public boolean updateTaskWithPessimisticLock(
            Integer id,
            String name,
            Boolean completed
    ) {

        // 1. 获取当前登录用户ID
        Long userId = getCurrentUserId();

        // 2. 查询任务并加悲观锁
        Task task = taskMapper.selectByIdAndUserIdForUpdate(
                id,
                userId
        );

        // 3. 检查任务是否存在
        if (task == null) {
            throw new BusinessException("任务不存在或无权修改");
        }

        // 4. 修改任务内容
        task.setName(name);
        task.setCompleted(completed);

        // 5. 更新数据库
        boolean updated = taskMapper.updateById(task) > 0;

        if (!updated) {
            throw new BusinessException("任务修改失败");
        }

        return true;
    }
}
