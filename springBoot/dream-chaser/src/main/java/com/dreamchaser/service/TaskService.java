
package com.dreamchaser.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.dreamchaser.dto.TaskPageQuery;
import com.dreamchaser.entity.Task;

import java.util.List;

public interface TaskService {

    // 查询当前登录用户的所有任务
    List<Task> getAllTasks();

    // 创建任务
    Task createTask(String name);

    // 修改任务
    boolean updateTask(
            Integer id,
            String name,
            Boolean completed,
            Integer version
    );
    // 删除任务
    boolean deleteTask(Integer id);
    // 分页和条件查询
    IPage<Task> getTaskPage(TaskPageQuery query);

    boolean updateTaskWithPessimisticLock(
            Integer id,
            String name,
            Boolean completed
    );
}
